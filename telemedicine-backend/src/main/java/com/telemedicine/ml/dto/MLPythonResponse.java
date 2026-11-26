package com.telemedicine.ml.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MLPythonResponse {
    private String disease;
    private String prediction;
    
    @JsonProperty("class")
    private int classValue;
    
    private double probability;
    private String risk;
}
