package com.rainbowforest.apigateway.filter;

import com.netflix.zuul.ZuulFilter;
import com.netflix.zuul.context.RequestContext;
import org.springframework.stereotype.Component;

/**
 * Zuul Error-Filter giải phóng Idempotency CacheEntry khi xảy ra exception trong quá trình proxy,
 * cho phép client retry an toàn với cùng Idempotency-Key.
 */
@Component
public class IdempotencyErrorZuulFilter extends ZuulFilter {

    private final IdempotencyZuulFilter idempotencyZuulFilter;

    public IdempotencyErrorZuulFilter(IdempotencyZuulFilter idempotencyZuulFilter) {
        this.idempotencyZuulFilter = idempotencyZuulFilter;
    }

    @Override
    public String filterType() {
        return "error";
    }

    @Override
    public int filterOrder() {
        return -1;
    }

    @Override
    public boolean shouldFilter() {
        RequestContext ctx = RequestContext.getCurrentContext();
        return ctx != null && ctx.get(IdempotencyZuulFilter.CTX_CACHE_ENTRY) instanceof IdempotencyZuulFilter.CacheEntry;
    }

    @Override
    public Object run() {
        RequestContext ctx = RequestContext.getCurrentContext();
        String key = (String) ctx.get(IdempotencyZuulFilter.CTX_CACHE_KEY);
        IdempotencyZuulFilter.CacheEntry entry = (IdempotencyZuulFilter.CacheEntry) ctx.get(IdempotencyZuulFilter.CTX_CACHE_ENTRY);
        idempotencyZuulFilter.removeEntry(key, entry);
        return null;
    }
}
