package com.telemedicine.common.entity;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface InvoiceRepository extends MongoRepository<Invoice, String> {
    List<Invoice> findByPatientIdOrderByIssuedDateDesc(String patientId);
    List<Invoice> findByPharmacyIdOrderByIssuedDateDesc(String pharmacyId);
    List<Invoice> findByPrescriptionId(String prescriptionId);
}
