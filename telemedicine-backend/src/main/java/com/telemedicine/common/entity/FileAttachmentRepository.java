package com.telemedicine.common.entity;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface FileAttachmentRepository extends MongoRepository<FileAttachment, String> {
    List<FileAttachment> findByEntityIdAndEntityType(String entityId, String entityType);
    List<FileAttachment> findByUploadedByUserId(String uploadedByUserId);
}
