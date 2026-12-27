package com.skincancerdetector.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.math.BigDecimal;
import java.time.OffsetDateTime;

/**
 * JPA entity mapped to the prediction_history table (database/schema.sql).
 * Stores only model scores — never images.
 */
@Entity
@Table(name = "prediction_history")
public class PredictionHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "predicted_class", nullable = false, length = 100)
    private String predictedClass;

    @Column(name = "confidence_score", nullable = false, precision = 8, scale = 6)
    private BigDecimal confidenceScore;

    @Column(name = "model_scores", nullable = false, columnDefinition = "json")
    private String modelScores;

    @Column(name = "model_status", nullable = false, length = 30)
    private String modelStatus;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt = OffsetDateTime.now();

    public PredictionHistory() {
    }

    public PredictionHistory(String predictedClass, BigDecimal confidenceScore,
                             String modelScores, String modelStatus) {
        this.predictedClass = predictedClass;
        this.confidenceScore = confidenceScore;
        this.modelScores = modelScores;
        this.modelStatus = modelStatus;
        this.createdAt = OffsetDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getPredictedClass() { return predictedClass; }
    public void setPredictedClass(String predictedClass) { this.predictedClass = predictedClass; }

    public BigDecimal getConfidenceScore() { return confidenceScore; }
    public void setConfidenceScore(BigDecimal confidenceScore) { this.confidenceScore = confidenceScore; }

    public String getModelScores() { return modelScores; }
    public void setModelScores(String modelScores) { this.modelScores = modelScores; }

    public String getModelStatus() { return modelStatus; }
    public void setModelStatus(String modelStatus) { this.modelStatus = modelStatus; }

    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime createdAt) { this.createdAt = createdAt; }
}
