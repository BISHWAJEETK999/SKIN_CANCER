package com.skincancerdetector.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Typed configuration for the Python AI service location,
 * bound from application.properties (ai.service.*).
 */
@ConfigurationProperties(prefix = "ai.service")
public class AiServiceProperties {

    private String baseUrl = "http://localhost:8001";
    private String predictPath = "/predict";
    private String healthPath = "/health";

    public String getBaseUrl() { return baseUrl; }
    public void setBaseUrl(String baseUrl) { this.baseUrl = baseUrl; }

    public String getPredictPath() { return predictPath; }
    public void setPredictPath(String predictPath) { this.predictPath = predictPath; }

    public String getHealthPath() { return healthPath; }
    public void setHealthPath(String healthPath) { this.healthPath = healthPath; }
}
