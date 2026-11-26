package com.telemedicine.ml.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class HeartMLRequest {
    private double age;
    private String sex;
    private String cp;
    private double trestbps;
    private double chol;
    private String fbs;
    private String restecg;
    private double thalch;
    private String exang;
    private double oldpeak;
    private String slope;
    private int ca;
    private String thal;
}
