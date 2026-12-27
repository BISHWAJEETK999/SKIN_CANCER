package com.skincancerdetector.controller;

import com.skincancerdetector.dto.HealthResponse;
import com.skincancerdetector.service.AiServiceClient;
import java.util.Map;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Backend health endpoint: reports both the Java backend status and
 * the live status of the Python AI service and its model.
 */
@RestController
@RequestMapping("/api")
@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173"})
public class HealthController {

    private final AiServiceClient aiServiceClient;

    public HealthController(AiServiceClient aiServiceClient) {
        this.aiServiceClient = aiServiceClient;
    }

    @GetMapping("/health")
    public HealthResponse health() {
        Map<String, Object> ai = aiServiceClient.health();
        if (ai == null) {
            return new HealthResponse("running", "offline", null, null);
        }
        Object modelStatus = ai.get("model_status");
        Object modelError = ai.get("model_error");
        return new HealthResponse(
                "running",
                modelStatus != null ? modelStatus.toString() : "unknown",
                modelError != null ? modelError.toString() : null,
                ai.get("model_info")
        );
    }
}
