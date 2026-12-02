package com.rainbowforest.apigateway.filter;

import com.netflix.zuul.ZuulFilter;
import com.netflix.zuul.context.RequestContext;
import org.springframework.stereotype.Component;
import org.springframework.util.StreamUtils;

import java.io.ByteArrayInputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.zip.GZIPInputStream;

/**
 * Zuul Post-Filter hoàn tất hoặc giải phóng Idempotency CacheEntry sau khi upstream xử lý xong,
 * tránh tình trạng inProgress=true bị kẹt vĩnh viễn gây 409 Conflict cho các lần retry hợp lệ.
 */
@Component
public class IdempotencyCompletionZuulFilter extends ZuulFilter {

    private static final int MAX_CACHEABLE_BODY_BYTES = 128 * 1024;
    private final IdempotencyZuulFilter idempotencyZuulFilter;

    public IdempotencyCompletionZuulFilter(IdempotencyZuulFilter idempotencyZuulFilter) {
        this.idempotencyZuulFilter = idempotencyZuulFilter;
    }

    @Override
    public String filterType() {
        return "post";
    }

    @Override
    public int filterOrder() {
        return 10;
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
        if (entry == null) {
            return null;
        }

        if (ctx.getThrowable() != null || ctx.get("error.status_code") != null) {
            idempotencyZuulFilter.removeEntry(key, entry);
            return null;
        }

        int status = ctx.getResponseStatusCode();
        if (status >= 500 || status <= 0) {
            idempotencyZuulFilter.removeEntry(key, entry);
            return null;
        }

        String cachedBody = ctx.getResponseBody();
        if (cachedBody == null && ctx.getResponseDataStream() != null) {
            try (InputStream is = ctx.getResponseDataStream()) {
                byte[] bytes = StreamUtils.copyToByteArray(is);
                ctx.setResponseDataStream(new ByteArrayInputStream(bytes));
                if (ctx.getResponseGZipped()) {
                    try (GZIPInputStream gis = new GZIPInputStream(new ByteArrayInputStream(bytes))) {
                        byte[] gunzipped = StreamUtils.copyToByteArray(gis);
                        if (gunzipped.length <= MAX_CACHEABLE_BODY_BYTES) {
                            cachedBody = new String(gunzipped, StandardCharsets.UTF_8);
                        } else {
                            idempotencyZuulFilter.removeEntry(key, entry);
                            return null;
                        }
                    }
                } else if (bytes.length <= MAX_CACHEABLE_BODY_BYTES) {
                    cachedBody = new String(bytes, StandardCharsets.UTF_8);
                } else {
                    // Response quá lớn để cache trong memory -> giải phóng key thay vì lưu body rỗng.
                    idempotencyZuulFilter.removeEntry(key, entry);
                    return null;
                }
            } catch (Exception e) {
                idempotencyZuulFilter.removeEntry(key, entry);
                return null;
            }
        }

        entry.markCompleted(status, cachedBody);
        return null;
    }
}
