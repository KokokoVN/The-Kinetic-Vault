package com.rainbowforest.apigateway.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.WebSecurityConfigurerAdapter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;

@Configuration
public class WebSecurityConfig extends WebSecurityConfigurerAdapter {

	@Value("${app.security.cors.allowed-origins:http://localhost:3000,http://localhost:3001}")
	private String corsAllowedOrigins;

	@Override
	protected void configure(HttpSecurity http) throws Exception {
		http
				.csrf().disable()
				.authorizeRequests()
				.anyRequest().permitAll();
	}

	@Bean
	public CorsConfigurationSource corsConfigurationSource() {
		CorsConfiguration config = new CorsConfiguration();
		List<String> origins = Arrays.stream(corsAllowedOrigins.split("\\s*,\\s*"))
				.filter(s -> !s.isEmpty())
				.collect(Collectors.toList());
		config.setAllowedOrigins(origins);
		config.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
		config.setAllowedHeaders(Arrays.asList(
				"Authorization", "Content-Type", "Accept", "Origin",
				"X-Requested-With", "X-Internal-Secret", "X-User-Id",
				"Idempotency-Key", "Cookie", "X-User-Role"));
		config.setExposedHeaders(Arrays.asList("Location", "Retry-After", "X-Total-Count"));
		config.setAllowCredentials(true);
		config.setMaxAge(3600L);

		UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
		source.registerCorsConfiguration("/**", config);
		return source;
	}

}
