package com.rainbowforest.saleservice.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.web.servlet.HandlerInterceptor;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import javax.servlet.http.HttpServletRequest;
import javax.servlet.http.HttpServletResponse;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;

/**
 * Bảo vệ toàn bộ endpoint /admin/sales/** trước truy cập trực tiếp bỏ qua API Gateway.
 * Cho phép request có X-User-Role chứa ADMIN (từ Gateway đã verify JWT) hoặc X-Internal-Secret hợp lệ.
 */
@Configuration
public class SaleAdminWebConfig implements WebMvcConfigurer {

    @Value("${internal.service.secret:}")
    private String expectedInternalSecret;

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(new HandlerInterceptor() {
            @Override
            public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {
                if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
                    return true;
                }
                String role = request.getHeader("X-User-Role");
                if (role != null && role.toUpperCase().contains("ADMIN")) {
                    return true;
                }
                String secret = request.getHeader("X-Internal-Secret");
                if (expectedInternalSecret != null && !expectedInternalSecret.trim().isEmpty()
                        && secret != null
                        && MessageDigest.isEqual(
                                expectedInternalSecret.getBytes(StandardCharsets.UTF_8),
                                secret.getBytes(StandardCharsets.UTF_8))) {
                    return true;
                }
                response.setStatus(HttpStatus.FORBIDDEN.value());
                response.setContentType("application/json;charset=UTF-8");
                response.getWriter().write("{\"error\":\"Forbidden\",\"message\":\"Admin privileges required.\"}");
                return false;
            }
        }).addPathPatterns("/admin/**");
    }
}
