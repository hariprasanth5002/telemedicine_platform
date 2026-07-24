package com.telemedicine.common.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.CompoundIndex;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.Date;

/**
 * Reference-based relationship between a Doctor and a Patient.
 * No user data is duplicated here — only IDs are stored.
 * Created when a doctor accepts a ConsultationRequest from a patient.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "patient_doctor_relationships")
@CompoundIndex(name = "doctor_patient_idx", def = "{'doctorId': 1, 'patientId': 1}", unique = true)
public class PatientDoctorRelationship {

    @Id
    private String id;

    private String doctorId;   // ref → users._id (DOCTOR)
    private String patientId;  // ref → users._id (PATIENT)

    @CreatedDate
    private Date createdAt;
}
