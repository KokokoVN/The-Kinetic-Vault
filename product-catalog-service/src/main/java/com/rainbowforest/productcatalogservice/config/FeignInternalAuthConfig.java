package com.rainbowforest.productcatalogservice.config;

import feign.RequestInterceptor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class FeignInternalAuthConfig {

    @Value("${internal.service.secret:}")
    private String internalSecret;

    @Bean
    public RequestInterceptor internalSecretFeignInterceptor() {
        return template -> {
            if (internalSecret != null && !internalSecret.trim().isEmpty()) {
                template.header("X-Internal-Secret", internalSecret);
            }
            template.header("User-Agent", "product-catalog-service/1.0");
        };
    }
}
