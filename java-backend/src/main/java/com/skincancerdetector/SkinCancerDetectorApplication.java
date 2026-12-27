package com.skincancerdetector;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Skin Cancer Detector — Java Spring Boot main application.
 *
 * Serves as the main backend: exposes REST APIs, validates input,
 * communicates with the Python AI inference service over HTTP, and
 * persists optional prediction history to MySQL via Spring Data JPA.
 */
@SpringBootApplication
public class Skin Cancer DetectorApplication {
    public static void main(String[] args) {
        SpringApplication.run(Skin Cancer DetectorApplication.class, args);
    }
}
