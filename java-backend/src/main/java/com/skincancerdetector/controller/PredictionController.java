package com.skincancerdetector.controller;

import com.skincancerdetector.dto.PredictionResponse;
import com.skincancerdetector.entity.PredictionHistory;
import com.skincancerdetector.service.HistoryService;
import com.skincancerdetector.service.PredictionService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * Image analysis endpoint: receives an upload, validates it, forwards
 * it to the Python AI service, and returns the model's real output.
 * Saving to history happens only through the separate, explicit
 * POST /api/history call — analysis alone never stores anything.
 */
@RestController
@RequestMapping("/api")
@CrossOrigin(origins = {"http://localhost:5173", "http://127.0.0.1:5173"})
public class PredictionController {

    private final PredictionService predictionService;
    private final HistoryService historyService;

    public PredictionController(PredictionService predictionService, HistoryService historyService) {
        this.predictionService = predictionService;
        this.historyService = historyService;
    }

    @PostMapping(path = "/predict", consumes = "multipart/form-data")
    public ResponseEntity<PredictionResponse> predict(@org.springframework.web.bind.annotation.RequestPart("file") MultipartFile file) {
        PredictionResponse response = predictionService.predict(file);
        return ResponseEntity.ok(response);
    }

    /**
     * Explicit, user-initiated save of the last prediction result.
     */
    @PostMapping("/history")
    public ResponseEntity<PredictionHistory> save(@RequestBody com.skincancerdetector.dto.SavePredictionRequest request) {
        PredictionHistory saved = historyService.save(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }
}
