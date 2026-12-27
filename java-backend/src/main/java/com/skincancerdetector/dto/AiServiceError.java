package com.skincancerdetector.dto;

/**
 * Shape of the Python AI service's error responses (FastAPI style:
 * { "detail": "..." }).
 */
public record AiServiceError(String detail) {
    public String message() {
        return detail != null ? detail : "Unknown AI service error.";
    }
}
