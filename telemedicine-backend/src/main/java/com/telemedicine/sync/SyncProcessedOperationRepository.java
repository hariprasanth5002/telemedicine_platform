package com.telemedicine.sync;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface SyncProcessedOperationRepository extends MongoRepository<SyncProcessedOperation, String> {
    Optional<SyncProcessedOperation> findByLocalEntityId(String localEntityId);
}
