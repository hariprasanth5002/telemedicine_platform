package com.telemedicine.ai.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ChatRequest {
    private String message;
    private String targetModel;
    private Map<String, Object> collectedData;
    private String selectedPatientId;
}
