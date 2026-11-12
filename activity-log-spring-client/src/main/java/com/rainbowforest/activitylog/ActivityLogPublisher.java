package com.rainbowforest.activitylog;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.rainbowforest.activitylog.client.ActivityLogFeignClient;
import com.rainbowforest.activitylog.client.ActivityLogRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;

@Component
public class ActivityLogPublisher {

    private static final Logger log = LoggerFactory.getLogger(ActivityLogPublisher.class);

    private final ActivityLogFeignClient activityLogClient;
    private final ObjectMapper objectMapper;

    public ActivityLogPublisher(ActivityLogFeignClient activityLogClient, ObjectMapper objectMapper) {
        this.activityLogClient = activityLogClient;
        this.objectMapper = objectMapper;
    }

    public void publish(
            String sourceService,
            String action,
            String resourceType,
            String resourceId,
            String httpMethod,
            String requestPath,
            Map<String, Object> detailExtra,
            String actorUsername,
            String actorUserId) {
        try {
            Map<String, Object> d = new LinkedHashMap<>();
            d.put("schemaVersion", 2);
            d.put("originatingService", sourceService);
            d.put("resourceType", resourceType);
            if (detailExtra != null) {
                for (Map.Entry<String, Object> e : detailExtra.entrySet()) {
                    if (e.getKey() != null) {
                        d.put(e.getKey(), e.getValue());
                    }
                }
            }
            d.put("at", Instant.now().toString());
            String performedBy = (actorUsername != null && !actorUsername.trim().isEmpty())
                    ? actorUsername.trim()
                    : "system";
            d.put("actorUsername", performedBy);
            d.put("actorUserId", (actorUserId != null && !actorUserId.trim().isEmpty())
                    ? actorUserId.trim()
                    : null);

            ActivityLogRequest req = new ActivityLogRequest();
            req.setAction(action);
            req.setResourceType(resourceType);
            req.setResourceId(resourceId);
            req.setHttpMethod(httpMethod);
            req.setRequestPath(requestPath);
            req.setActorUsername(actorUsername != null ? actorUsername.trim() : null);
            req.setActorUserId(actorUserId != null ? actorUserId.trim() : null);
            req.setPerformedBy(performedBy);
            req.setDetailJson(objectMapper.writeValueAsString(d));
            activityLogClient.log(req);
        } catch (Exception e) {
            log.warn("Không ghi activity log [{}] {}: {}", sourceService, action, e.toString());
        }
    }
}
