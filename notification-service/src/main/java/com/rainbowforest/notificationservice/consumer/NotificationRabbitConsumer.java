package com.rainbowforest.notificationservice.consumer;

import com.rainbowforest.activitylog.ActivityLogPublisher;
import com.rainbowforest.notificationservice.config.RabbitMQConfig;
import com.rainbowforest.notificationservice.dto.SendNotificationRequest;
import com.rainbowforest.notificationservice.entity.NotificationMessage;
import com.rainbowforest.notificationservice.service.NotificationDispatchService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import java.util.LinkedHashMap;
import java.util.Map;

@Component
public class NotificationRabbitConsumer {

    private static final Logger log = LoggerFactory.getLogger(NotificationRabbitConsumer.class);

    private final NotificationDispatchService dispatchService;
    private final ActivityLogPublisher activityLogPublisher;

    public NotificationRabbitConsumer(
            NotificationDispatchService dispatchService,
            ActivityLogPublisher activityLogPublisher) {
        this.dispatchService = dispatchService;
        this.activityLogPublisher = activityLogPublisher;
    }

    @RabbitListener(queues = RabbitMQConfig.NOTIFICATION_QUEUE)
    public void consumeNotificationMessage(SendNotificationRequest request) {
        if (request == null) {
            log.warn("[RabbitMQ Consumer] Nhận message rỗng hoặc null, bỏ qua.");
            return;
        }

        log.info("[RabbitMQ Consumer] Nhận message từ queue [{}] | Kênh: {} | Người nhận: {} | Tiêu đề: {}",
                RabbitMQConfig.NOTIFICATION_QUEUE,
                request.getChannel(),
                maskRecipient(request.getRecipient()),
                request.getSubject());

        try {
            NotificationMessage saved = dispatchService.send(request);
            log.info("[RabbitMQ Consumer] Gửi thông báo thành công (Message ID: {})", saved.getId());

            // Ghi nhật ký activity log
            Map<String, Object> after = new LinkedHashMap<>();
            after.put("messageId", saved.getId());
            after.put("channel", request.getChannel());
            after.put("recipientMasked", maskRecipient(request.getRecipient()));
            after.put("subject", request.getSubject());
            after.put("source", "RabbitMQ_Consumer");

            Map<String, Object> detail = new LinkedHashMap<>();
            detail.put("resourceType", "NotificationMessage");
            detail.put("after", after);

            activityLogPublisher.publish(
                    "notification-service",
                    "NOTIFICATION_SEND_RABBITMQ",
                    "NotificationMessage",
                    String.valueOf(saved.getId()),
                    "AMQP",
                    RabbitMQConfig.NOTIFICATION_QUEUE,
                    detail,
                    null,
                    null
            );
        } catch (Exception ex) {
            log.error("[RabbitMQ Consumer] Lỗi khi xử lý thông báo qua RabbitMQ: {}", ex.getMessage(), ex);
            // Ném lỗi để Spring AMQP retry theo cấu hình (retry max-attempts)
            throw new RuntimeException("Lỗi xử lý gửi notification qua RabbitMQ", ex);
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

