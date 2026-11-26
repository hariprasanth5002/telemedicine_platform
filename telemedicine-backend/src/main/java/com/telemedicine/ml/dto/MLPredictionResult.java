package com.telemedicine.ml.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MLPredictionResult {
    private String disease;
    private String modelName;
    private String prediction;
    private double probability;
    private String risk;
    private int classCode;
    private boolean executed;
    private List<String> missingFeatures;
    private String note;
}
