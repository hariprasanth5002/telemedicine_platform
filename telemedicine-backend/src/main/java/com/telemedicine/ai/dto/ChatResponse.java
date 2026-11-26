package com.telemedicine.ai.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import com.telemedicine.ml.dto.MissingDataStrategyResponse.FeatureStrategy;
import com.telemedicine.ml.dto.MLPredictionResponse;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChatResponse {
    private String reply;
    private String provider;
    private String timestamp;
    
    // CDSS fields
    private String targetModel;
    private List<FeatureStrategy> missingFeatures;
    private boolean isEmergency;
    private MLPredictionResponse prediction;
}
