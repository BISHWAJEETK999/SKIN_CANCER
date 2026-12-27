package com.skincancerdetector.dto;

import java.util.Map;

/**
 * Request body for POST /api/history — saving a prediction the user
 * explicitly chose to keep. The image itself is never sent or stored.
 */
public record SavePredictionRequest(
        String predictedClass,
        Double confidenceScore,
        Map<String, Double> allClassProbabilities,
        String predictionStatus
) {
}
