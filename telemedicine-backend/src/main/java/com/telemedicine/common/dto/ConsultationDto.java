package com.telemedicine.common.dto;

import lombok.Data;

import java.util.Date;
import java.util.List;

@Data
public class ConsultationDto {

    private String appointmentId;

    // Vitals
    private Double height;
    private Double weight;
    private String bloodPressure;
    private Integer pulse;
    private Double oxygenSaturation;
    private Double temperature;
    private Double sugar;           // Blood glucose mg/dL

    private List<String> chiefComplaints;
    private List<String> symptoms;
    private String observations;
    private String primaryDiagnosis;
    private String secondaryDiagnosis;
    private String severity;
    private String doctorNotes;
    private String patientVisibleNotes;
    private String privateClinicalNotes;
    private String notes;

    private List<String> investigationRequestIds;
    private List<String> labTests;

    private String prescriptionId;
    private List<String> healthRecordIds;

    private Date followUpDate;
    private String followUpRemarks;

    private String status;
    private String requestId;
    private Date consultationDate;
}
