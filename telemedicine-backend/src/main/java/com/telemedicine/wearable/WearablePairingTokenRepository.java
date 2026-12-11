package com.telemedicine.wearable;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WearablePairingTokenRepository extends MongoRepository<WearablePairingToken, String> {

    List<WearablePairingToken> findAllByPatientUserIdAndUsedAtIsNullAndRevokedAtIsNull(String patientUserId);
}
