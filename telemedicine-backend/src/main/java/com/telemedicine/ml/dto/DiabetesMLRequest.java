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
public class DiabetesMLRequest {
    @JsonProperty("Pregnancies")
    private double pregnancies;
    
    @JsonProperty("Glucose")
    private double glucose;
    
    @JsonProperty("BloodPressure")
    private double bloodPressure;
    
    @JsonProperty("SkinThickness")
    private double skinThickness;
    
    @JsonProperty("Insulin")
    private double insulin;
    
    @JsonProperty("BMI")
    private double bmi;
    
    @JsonProperty("DiabetesPedigreeFunction")
    private double diabetesPedigreeFunction;
    
    @JsonProperty("Age")
    private int age;
}
