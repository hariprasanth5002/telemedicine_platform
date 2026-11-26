package com.telemedicine.ml.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import org.springframework.data.mongodb.core.index.Indexed;

import java.util.Date;
import java.util.List;
import java.util.Map;

/**
 * Persists every ML prediction result to MongoDB.
 * Stored in the "ml_predictions" collection.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "ml_predictions")
public class MLPrediction {

    @Id
    private String id;

    @Indexed
    private String patientId;       // User.id of the patient

    private String requestedBy;     // User.id of the requesting doctor (if applicable)

    private String disease;         // "diabetes", "heart", "ckd"

    private String prediction;      // "Diabetes", "No Heart Disease", etc.

    private int classValue;         // 0 or 1

    private double probability;

    private String risk;            // MINIMAL, LOW, MODERATE, HIGH

    private String modelVersion;

    private List<Map<String, Object>> topFactors;

    private String disclaimer;

    private String consultationPriority;

    private String recommendedAction;

    private boolean isEmergency;

    /** The clinical input features sent to the model (for audit). */
    private Map<String, Object> inputFeatures;

    @CreatedDate
    private Date createdAt;
}
