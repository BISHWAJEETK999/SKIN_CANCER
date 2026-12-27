package com.skincancerdetector.service;

import com.skincancerdetector.dto.PredictionResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

/**
 * Prediction orchestration: validates the upload, delegates inference
 * to the Python AI service, and shapes the API response.
 * Follows Single Responsibility — persistence lives in HistoryService.
 */
@Service
public class PredictionService {

    private static final long MAX_SIZE = 10L * 1024 * 1024; // 10 MB

    private final AiServiceClient aiServiceClient;
    private final ObjectMapper objectMapper;

    public PredictionService(AiServiceClient aiServiceClient, ObjectMapper objectMapper) {
        this.aiServiceClient = aiServiceClient;
        this.objectMapper = objectMapper;
    }

    @SuppressWarnings("unchecked")
    public PredictionResponse predict(MultipartFile file) {
        validate(file);

        Map<String, Object> raw = aiServiceClient.predict(file);

        Map<String, Double> probabilities =
                (Map<String, Double>) raw.get("all_class_probabilities");

        return new PredictionResponse(
                (String) raw.get("predicted_class"),
                ((Number) raw.get("confidence_score")).doubleValue(),
                probabilities,
                (String) raw.get("prediction_status"),
                null
        );
    }

    private void validate(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(org.springframework.http.HttpStatus.BAD_REQUEST,
                    "Please choose an image to analyze.");
        }
        String name = file.getOriginalFilename() != null ? file.getOriginalFilename().toLowerCase() : "";
        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase() : "";
        boolean typeOk = contentType.equals("image/jpeg") || contentType.equals("image/jpg")
                || contentType.equals("image/png")
                || name.endsWith(".jpg") || name.endsWith(".jpeg") || name.endsWith(".png");
        if (!typeOk) {
            throw new ApiException(org.springframework.http.HttpStatus.BAD_REQUEST,
                    "Unsupported file type. Please upload a JPG, JPEG, or PNG image.");
        }
        if (file.getSize() > MAX_SIZE) {
            throw new ApiException(org.springframework.http.HttpStatus.BAD_REQUEST,
                    "File is too large. Maximum size is 10 MB.");
        }
    }

    public String scoresToJson(Map<String, Double> probabilities) {
        try {
            return objectMapper.writeValueAsString(
                    probabilities != null ? probabilities : Map.of());
        } catch (Exception ex) {
            return "{}";
        }
    }
}
