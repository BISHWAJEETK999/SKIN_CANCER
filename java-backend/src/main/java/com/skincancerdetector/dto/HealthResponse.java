package com.skincancerdetector.dto;

/**
 * Aggregated health status: Java backend plus the Python AI service.
 */
public record HealthResponse(
        String backendStatus,
        String aiServiceStatus,
        String aiModelError,
        Object aiModelInfo
) {
}
