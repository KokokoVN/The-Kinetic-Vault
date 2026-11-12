package com.rainbowforest.orderservice.producer;

import com.rainbowforest.orderservice.config.RabbitMQConfig;
import com.rainbowforest.orderservice.dto.SendNotificationRequest;
import com.rainbowforest.orderservice.feignclient.NotificationClient;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class OrderNotificationPublisher {

    private static final Logger log = LoggerFactory.getLogger(OrderNotificationPublisher.class);

    private final RabbitTemplate rabbitTemplate;
    private final NotificationClient notificationClient;

    @Value("${app.rabbitmq.enabled:true}")
    private boolean rabbitEnabled;

    public OrderNotificationPublisher(
            @Autowired(required = false) RabbitTemplate rabbitTemplate,
            NotificationClient notificationClient) {
        this.rabbitTemplate = rabbitTemplate;
        this.notificationClient = notificationClient;
    }

    /**
     * Gửi yêu cầu thông báo (email/SMS/thông báo hệ thống).
     * Ưu tiên bắn qua RabbitMQ Exchange để xử lý bất đồng bộ không gây nghẽn luồng.
     * Tự động fallback sang gọi trực tiếp qua Feign Client nếu RabbitMQ mất kết nối hoặc tắt.
     */
    public void sendNotification(SendNotificationRequest request) {
        if (request == null) {
            return;
        }

        if (rabbitEnabled && rabbitTemplate != null) {
            try {
                rabbitTemplate.convertAndSend(
                        RabbitMQConfig.EXCHANGE_NAME,
                        RabbitMQConfig.ROUTING_KEY_NOTIFICATION,
                        request
                );
                log.info("[RabbitMQ Producer] Đã đưa yêu cầu gửi thông báo vào hàng đợi thành công cho: {}",
                        maskRecipient(request.getRecipient()));
                return;
            } catch (Exception e) {
                log.warn("[RabbitMQ Producer] Không thể kết nối hoặc gửi qua RabbitMQ ({}). Tự động fallback sang HTTP FeignClient...",
                        e.getMessage());
            }
        }

        // Fallback sang gọi REST Feign Client trực tiếp nếu RabbitMQ không khả dụng
        try {
            notificationClient.send(request);
            log.info("[HTTP Fallback] Đã gửi thông báo trực tiếp qua NotificationClient cho: {}",
                    maskRecipient(request.getRecipient()));
        } catch (Exception ex) {
            log.warn("[HTTP Fallback] Gửi thông báo trực tiếp qua NotificationClient thất bại: {}", ex.getMessage());
        }
    }

    private static String maskRecipient(String r) {
        if (r == null || r.trim().isEmpty()) {
            return "—";
        }
        String t = r.trim();
        if (t.length() <= 4) {
            return "****";
        }
        return "****" + t.substring(t.length() - 4);
    }
}

