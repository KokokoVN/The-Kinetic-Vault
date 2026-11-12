package com.rainbowforest.inventoryservice.config;

import org.redisson.Redisson;
import org.redisson.api.RedissonClient;
import org.redisson.config.Config;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import javax.annotation.PreDestroy;

@Configuration
public class RedissonConfig {

    private static final Logger log = LoggerFactory.getLogger(RedissonConfig.class);

    @Value("${spring.redis.host:localhost}")
    private String redisHost;

    @Value("${spring.redis.port:6379}")
    private int redisPort;

    private RedissonClient client;

    @Bean
    public RedissonClient redissonClient() {
        try {
            Config config = new Config();
            config.useSingleServer()
                    .setAddress("redis://" + redisHost + ":" + redisPort)
                    .setConnectTimeout(1500)
                    .setTimeout(1500)
                    .setRetryAttempts(1)
                    .setConnectionMinimumIdleSize(1)
                    .setConnectionPoolSize(4);
            this.client = Redisson.create(config);
            return this.client;
        } catch (Exception e) {
            log.warn("Redis không khả dụng tại {}:{} ({}). Inventory Service sẽ dùng Pessimistic DB Lock dự phòng.",
                    redisHost, redisPort, e.getMessage());
            return null;
        }
    }

    @PreDestroy
    public void destroy() {
        if (this.client != null) {
            try {
                this.client.shutdown();
            } catch (Exception ignored) {
            }
        }
    }
}
