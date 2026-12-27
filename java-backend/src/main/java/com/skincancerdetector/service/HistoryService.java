package com.skincancerdetector.service;

import com.skincancerdetector.dto.SavePredictionRequest;
import com.skincancerdetector.entity.PredictionHistory;
import com.skincancerdetector.repository.PredictionHistoryRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Persistence for optional, user-initiated prediction history.
 * Only scores are saved — never images.
 */
@Service
public class HistoryService {

    private static final int MAX_CLASS_LENGTH = 100;

    private final PredictionHistoryRepository repository;
    private final ObjectMapper objectMapper;

    public HistoryService(PredictionHistoryRepository repository, ObjectMapper objectMapper) {
        this.repository = repository;
        this.objectMapper = objectMapper;
    }

    @Transactional
    public PredictionHistory save(SavePredictionRequest request) {
        if (request.predictedClass() == null || request.predictedClass().isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "predictedClass is required.");
        }
        if (request.confidenceScore() == null || request.confidenceScore() < 0 || request.confidenceScore() > 1) {
            throw new ApiException(HttpStatus.BAD_REQUEST,
                    "confidenceScore must be between 0 and 1.");
        }

        PredictionHistory record = new PredictionHistory(
                truncate(request.predictedClass().trim()),
                BigDecimal.valueOf(request.confidenceScore()).setScale(6, RoundingMode.HALF_UP),
                scoresToJson(request.allClassProbabilities()),
                request.predictionStatus() != null ? request.predictionStatus() : "success"
        );
        return repository.save(record);
    }

    @Transactional(readOnly = true)
    public List<PredictionHistory> getRecent() {
        return repository.findTop50ByOrderByCreatedAtDesc();
    }

    @Transactional
    public void delete(Long id) {
        if (!repository.existsById(id)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Prediction record not found.");
        }
        repository.deleteById(id);
    }

    String scoresToJson(Map<String, Double> probabilities) {
        try {
            return objectMapper.writeValueAsString(probabilities != null ? probabilities : Map.of());
        } catch (JsonProcessingException ex) {
            return "{}";
        }
    }

    private String truncate(String value) {
        return value.length() > MAX_CLASS_LENGTH ? value.substring(0, MAX_CLASS_LENGTH) : value;
    }
}
