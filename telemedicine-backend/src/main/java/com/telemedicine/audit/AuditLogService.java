package com.telemedicine.audit;

import com.telemedicine.common.entity.AuditLog;
import com.telemedicine.common.entity.AuditLogRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Date;

@Service
public class AuditLogService {

    @Autowired
    private AuditLogRepository auditLogRepository;

    public void logAction(
            String doctorId,
            String patientId,
            String appointmentId,
            String action,
            String oldValue,
            String newValue) {

        AuditLog log = AuditLog.builder()
                .doctorId(doctorId)
                .patientId(patientId)
                .appointmentId(appointmentId)
                .action(action)
                .oldValue(oldValue)
                .newValue(newValue)
                .timestamp(new Date())
                .build();
        auditLogRepository.save(log);
    }
}