-- ============================================================
-- Skin Cancer Detector — MySQL schema
-- ============================================================
-- Apply before starting the Java backend:
--   mysql -u root -p < database/schema.sql
--
-- Stores ONLY prediction scores, never images. Saving a record is
-- always an explicit user action in the UI.
-- ============================================================

CREATE DATABASE IF NOT EXISTS skin_cancer_detector
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE skin_cancer_detector;

CREATE TABLE IF NOT EXISTS prediction_history (
  id               BIGINT       NOT NULL AUTO_INCREMENT,
  predicted_class  VARCHAR(100) NOT NULL,
  confidence_score DECIMAL(8,6) NOT NULL,
  model_scores     JSON         NOT NULL,
  model_status     VARCHAR(30)  NOT NULL DEFAULT 'success',
  patient_name     VARCHAR(80)  NULL,
  patient_age      INT          NULL,
  patient_gender   VARCHAR(20)  NULL,
  patient_notes    VARCHAR(255) NULL,
  created_at       TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (id),
  KEY idx_prediction_history_created_at (created_at)
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci;
