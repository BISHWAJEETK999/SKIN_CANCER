package com.skincancerdetector.service;

import com.skincancerdetector.config.AiServiceProperties;
import com.skincancerdetector.dto.AiServiceError;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.HashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.http.MediaType;
import org.springframework.http.client.MultipartBodyBuilder;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.multipart.MultipartFile;

/**
 * HTTP client for the Python FastAPI inference service.
 * The Java backend never duplicates the model — all inference happens
 * in the Python service, called over REST.
 */
@Service
public class AiServiceClient {

    private static final Logger log = LoggerFactory.getLogger(AiServiceClient.class);

    private final RestClient restClient;
    private final AiServiceProperties properties;
    private final ObjectMapper objectMapper;

    public AiServiceClient(AiServiceProperties properties, ObjectMapper objectMapper) {
        this.properties = properties;
        this.objectMapper = objectMapper;
        this.restClient = RestClient.builder()
                .baseUrl(properties.getBaseUrl())
                .build();
    }

    /**
     * Forwards the uploaded image to the Python /predict endpoint.
     * Returns the raw JSON response as a map of fields.
     */
    public Map<String, Object> predict(MultipartFile file) {
        ByteArrayResource imageResource = new ByteArrayResource(resourceBytes(file)) {
            @Override
            public String getFilename() {
                return file.getOriginalFilename() != null ? file.getOriginalFilename() : "image.jpg";
            }
        };

        MultipartBodyBuilder multipart = new MultipartBodyBuilder();
        MediaType contentType = resolveImageType(file.getContentType());
        multipart.part("file", imageResource)
                .filename(imageResource.getFilename())
                .contentType(contentType);

        try {
            ResponseEntity<String> response = restClient.post()
                    .uri(properties.getPredictPath())
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(multipart.build())
                    .retrieve()
                    .toEntity(String.class);

            return parseSuccess(response.getBody());
        } catch (RestClientException ex) {
            throw toServiceException(ex);
        }
    }

    /**
     * Calls the Python /health endpoint. Returns the parsed body,
     * or null when the service is unreachable.
     */
    @SuppressWarnings("unchecked")
    public Map<String, Object> health() {
        try {
            ResponseEntity<String> response = restClient.get()
                    .uri(properties.getHealthPath())
                    .retrieve()
                    .toEntity(String.class);
            if (!response.getStatusCode().is2xxSuccessful()) {
                return null;
            }
            return objectMapper.readValue(response.getBody(), Map.class);
        } catch (Exception ex) {
            log.debug("AI service health check failed: {}", ex.getMessage());
            return null;
        }
    }

    private MediaType resolveImageType(String contentType) {
        if (contentType == null || contentType.isBlank()) {
            return MediaType.APPLICATION_OCTET_STREAM;
        }
        try {
            return MediaType.parseMediaType(contentType);
        } catch (IllegalArgumentException ex) {
            return MediaType.APPLICATION_OCTET_STREAM;
        }
    }

    private byte[] resourceBytes(MultipartFile file) {
        try {
            byte[] bytes = file.getBytes();
            if (bytes == null || bytes.length == 0) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "No image data received.");
            }
            return bytes;
        } catch (ApiException e) {
            throw e;
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "The image could not be read.");
        }
    }

    private Map<String, Object> parseSuccess(String body) {
        try {
            JsonNode node = objectMapper.readTree(body);
            Map<String, Object> result = new HashMap<>();
            result.put("predicted_class", node.path("predicted_class").asText());
            result.put("confidence_score", node.path("confidence_score").asDouble());
            result.put("prediction_status", node.path("prediction_status").asText());

            Map<String, Double> probabilities = new HashMap<>();
            JsonNode probsNode = node.path("all_class_probabilities");
            probsNode.fieldNames().forEachRemaining(name ->
                    probabilities.put(name, probsNode.path(name).asDouble()));
            result.put("all_class_probabilities", probabilities);

            if (!"success".equals(result.get("prediction_status"))) {
                throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR,
                        "The AI service could not analyze this image.");
            }
            return result;
        } catch (ApiException e) {
            throw e;
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "The AI service returned an unexpected response.");
        }
    }

    private ApiException toServiceException(RestClientException ex) {
        log.error("AI service call failed: {}", ex.getMessage());
        try {
            String body = ex instanceof org.springframework.web.client.HttpStatusCodeException httpEx
                    ? httpEx.getResponseBodyAsString()
                    : null;
            if (body != null && !body.isBlank()) {
                AiServiceError err = objectMapper.readValue(body, AiServiceError.class);
                HttpStatus status = ex instanceof org.springframework.web.client.HttpStatusCodeException h
                        ? HttpStatus.valueOf(h.getStatusCode().value())
                        : HttpStatus.INTERNAL_SERVER_ERROR;
                return new ApiException(status, err.message());
            }
        } catch (Exception ignored) {
            // fall through to the generic message
        }
        return new ApiException(HttpStatus.SERVICE_UNAVAILABLE,
                "The Python AI inference service is unreachable. Start it with: uvicorn main:app --port 8001");
    }
}
