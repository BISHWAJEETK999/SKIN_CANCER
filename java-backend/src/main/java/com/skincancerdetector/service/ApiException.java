package com.skincancerdetector.service;

import org.springframework.http.HttpStatus;

/**
 * Application-level exception carrying an HTTP status and a safe,
 * user-facing message. Handled centrally by GlobalExceptionHandler.
 */
public class ApiException extends RuntimeException {

    private final HttpStatus status;

    public ApiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus getStatus() {
        return status;
    }
}
