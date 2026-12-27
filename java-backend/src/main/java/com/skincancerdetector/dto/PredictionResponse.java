package com.skincancerdetector.dto;

import java.util.Map;

/**
 * Response returned by POST /api/predict.
 * Mirrors the Python AI service's JSON contract exactly.
 */
public record PredictionResponse(
        String predictedClass,
        double confidenceScore,
        Map<String, Double> allClassProbabilities,
        String predictionStatus,
        Long historyId
) {
}
