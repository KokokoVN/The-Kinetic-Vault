package com.rainbowforest.orderservice.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.AntPathMatcher;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import javax.servlet.FilterChain;
import javax.servlet.ServletException;
import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class OrderJwtAuthenticationFilter extends OncePerRequestFilter {

    private static final Pattern ORDER_POST_USER = Pattern.compile("^/order/(\\d+)$");

    private final OrderJwtProperties properties;
    private final AntPathMatcher pathMatcher = new AntPathMatcher();

    @org.springframework.beans.factory.annotation.Value("${internal.service.secret:}")
    private String internalSecret;

    public OrderJwtAuthenticationFilter(OrderJwtProperties properties) {
        this.properties = properties;
    }

    private String resolveEffectiveSigningKey(String rawSecret) {
        byte[] keyBytes = rawSecret.getBytes(StandardCharsets.UTF_8);
        if (keyBytes.length < 64) {
            try {
                keyBytes = java.security.MessageDigest.getInstance("SHA-512").digest(keyBytes);
            } catch (java.security.NoSuchAlgorithmException e) {
                throw new IllegalStateException("SHA-512 not available", e);
            }
        }
        return new String(keyBytes, StandardCharsets.UTF_8);
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        if (!properties.getValidation().isEnabled()) {
            return true;
        }
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }
        String path = normalizedPath(request);
        if (path.startsWith("/internal/")) {
            return true;
        }
        String reqInternalSecret = request.getHeader("X-Internal-Secret");
        if (StringUtils.hasText(internalSecret) && StringUtils.hasText(reqInternalSecret)
                && java.security.MessageDigest.isEqual(
                        internalSecret.getBytes(StandardCharsets.UTF_8),
                        reqInternalSecret.getBytes(StandardCharsets.UTF_8))) {
            return true;
        }
        for (String pattern : properties.publicPathPatterns()) {
            if (pathMatcher.match(pattern.trim(), path)) {
                return true;
            }
        }
        return false;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {
        if (!StringUtils.hasText(properties.getSecret())) {
            writeJson(response, HttpServletResponse.SC_SERVICE_UNAVAILABLE,
                    "Cấu hình JWT thiếu jwt.secret");
            return;
        }

        String header = request.getHeader("Authorization");
        if (!StringUtils.hasText(header) || !header.regionMatches(true, 0, "Bearer ", 0, 7)) {
            writeJson(response, HttpServletResponse.SC_UNAUTHORIZED,
                    "Thiếu hoặc sai định dạng Authorization (Bearer access token)");
            return;
        }
        String token = header.substring(7).trim();
        if (!StringUtils.hasText(token)) {
            writeJson(response, HttpServletResponse.SC_UNAUTHORIZED, "Token rỗng");
            return;
        }

        final Claims claims;
        try {
            claims = Jwts.parser()
                    .setSigningKey(resolveEffectiveSigningKey(properties.getSecret()))
                    .parseClaimsJws(token)
                    .getBody();
        } catch (Exception e) {
            writeJson(response, HttpServletResponse.SC_UNAUTHORIZED, "Token không hợp lệ hoặc đã hết hạn");
            return;
        }

        Object typ = claims.get("typ");
        if (typ != null && "refresh".equalsIgnoreCase(typ.toString())) {
            writeJson(response, HttpServletResponse.SC_UNAUTHORIZED,
                    "Cần access token, không dùng refresh token cho endpoint này");
            return;
        }
        if (typ != null && !"access".equalsIgnoreCase(typ.toString())) {
            writeJson(response, HttpServletResponse.SC_UNAUTHORIZED, "Loại token không hợp lệ");
            return;
        }

        String path = normalizedPath(request);
        if ("POST".equalsIgnoreCase(request.getMethod())) {
            Matcher m = ORDER_POST_USER.matcher(path);
            if (m.matches()) {
                long pathUserId = Long.parseLong(m.group(1));
                Object uidObj = claims.get("uid");
                if (uidObj == null) {
                    writeJson(response, HttpServletResponse.SC_UNAUTHORIZED, "Token thiếu uid");
                    return;
                }
                long tokenUid = ((Number) uidObj).longValue();
                if (tokenUid != pathUserId) {
                    writeJson(response, HttpServletResponse.SC_FORBIDDEN,
                            "userId trong URL không khớp với token");
                    return;
                }
            }
        }

        filterChain.doFilter(request, response);
    }

    private static String normalizedPath(HttpServletRequest request) {
        String uri = request.getRequestURI();
        String ctx = request.getContextPath();
        if (ctx != null && !ctx.isEmpty() && uri.startsWith(ctx)) {
            uri = uri.substring(ctx.length());
        }
        if (uri.isEmpty()) {
            return "/";
        }
        return uri;
    }

    private static void writeJson(HttpServletResponse response, int status, String message) throws IOException {
        response.setStatus(status);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        String body = "{\"error\":\"" + (status == 403 ? "Forbidden" : status == 503 ? "Service Unavailable" : "Unauthorized")
                + "\",\"message\":\"" + escapeJson(message) + "\"}";
        response.getOutputStream().write(body.getBytes(StandardCharsets.UTF_8));
    }

    private static String escapeJson(String s) {
        if (s == null) {
            return "";
        }
        return s.replace("\\", "\\\\").replace("\"", "\\\"");
    }
}
