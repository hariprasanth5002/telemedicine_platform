package com.telemedicine.ml.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CkdMLRequest {
    private double age;
    private double bp;
    private double sg;
    private double al;
    private double su;
    private double bgr;
    private double bu;
    private double sc;
    private double sod;
    private double pot;
    private double hemo;
    private double pcv;
    private double wc;
    private double rc;
    private String rbc;
    private String pc;
    private String pcc;
    private String ba;
    private String htn;
    private String dm;
    private String cad;
    private String appet;
    private String pe;
    private String ane;
}
