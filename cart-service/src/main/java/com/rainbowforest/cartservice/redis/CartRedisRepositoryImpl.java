package com.rainbowforest.cartservice.redis;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Repository;
import redis.clients.jedis.Jedis;
import redis.clients.jedis.JedisPool;
import redis.clients.jedis.exceptions.JedisConnectionException;

import java.io.IOException;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Repository
public class CartRedisRepositoryImpl implements CartRedisRepository {

    private static final Logger log = LoggerFactory.getLogger(CartRedisRepositoryImpl.class);

    private final ObjectMapper objectMapper = new ObjectMapper();

    /** Fallback bộ nhớ trong trường hợp Redis chưa bật hoặc quá tải để không làm sập giỏ hàng. */
    private final ConcurrentHashMap<String, Set<String>> fallbackStore = new ConcurrentHashMap<>();

    @Autowired(required = false)
    private JedisPool jedisPool;

    private interface JedisWork<T> {
        T run(Jedis j) throws Exception;
    }

    private interface FallbackWork<T> {
        T run();
    }

    private <T> T withJedisOrFallback(JedisWork<T> work, FallbackWork<T> fallback) {
        if (jedisPool == null) {
            return fallback.run();
        }
        try (Jedis j = jedisPool.getResource()) {
            return work.run(j);
        } catch (JedisConnectionException first) {
            try (Jedis j = jedisPool.getResource()) {
                return work.run(j);
            } catch (Exception second) {
                log.warn("Redis unavailable in CartRedisRepositoryImpl, using in-memory fallback: {}", second.getMessage());
                return fallback.run();
            }
        } catch (Exception e) {
            log.warn("Redis error in CartRedisRepositoryImpl, using in-memory fallback: {}", e.getMessage());
            return fallback.run();
        }
    }

    @Override
    public void addItemToCart(String key, Object item) {
        final String jsonObject;
        try {
            jsonObject = objectMapper.writeValueAsString(item);
        } catch (JsonProcessingException e) {
            throw new RuntimeException(e);
        }
        fallbackStore.computeIfAbsent(key, k -> ConcurrentHashMap.newKeySet()).add(jsonObject);
        withJedisOrFallback(j -> {
            j.sadd(key, jsonObject);
            return null;
        }, () -> null);
    }

    @Override
    public Collection<Object> getCart(String key, Class<?> type) {
        Collection<Object> cart = new ArrayList<>();
        Set<String> members = withJedisOrFallback(
                j -> j.smembers(key),
                () -> fallbackStore.getOrDefault(key, Collections.emptySet())
        );
        if (members != null && !members.isEmpty()) {
            Set<String> copy = ConcurrentHashMap.newKeySet();
            copy.addAll(members);
            fallbackStore.put(key, copy);
            for (String smember : members) {
                try {
                    cart.add(objectMapper.readValue(smember, type));
                } catch (IOException e) {
                    throw new RuntimeException(e);
                }
            }
        }
        return cart;
    }

    @Override
    public void deleteItemFromCart(String key, Object item) {
        final String itemCart;
        try {
            itemCart = objectMapper.writeValueAsString(item);
        } catch (JsonProcessingException e) {
            throw new RuntimeException(e);
        }
        Set<String> local = fallbackStore.get(key);
        if (local != null) {
            local.remove(itemCart);
        }
        withJedisOrFallback(j -> {
            j.srem(key, itemCart);
            return null;
        }, () -> null);
    }

    @Override
    public void deleteCart(String key) {
        fallbackStore.remove(key);
        withJedisOrFallback(j -> {
            j.del(key);
            return null;
        }, () -> null);
    }

    @Override
    public Set<String> findCartKeys(String pattern) {
        return withJedisOrFallback(
                j -> j.keys(pattern),
                () -> new HashSet<>(fallbackStore.keySet())
        );
    }
}
