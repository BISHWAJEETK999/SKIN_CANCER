package com.skincancerdetector.repository;

import com.skincancerdetector.entity.PredictionHistory;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/**
 * Spring Data JPA repository for prediction history.
 * Derived queries cover the SQL needed by the history endpoints.
 */
@Repository
public interface PredictionHistoryRepository extends JpaRepository<PredictionHistory, Long> {

    List<PredictionHistory> findTop50ByOrderByCreatedAtDesc();
}
