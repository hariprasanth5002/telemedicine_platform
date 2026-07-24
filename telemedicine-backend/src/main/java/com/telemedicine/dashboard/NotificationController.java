package com.telemedicine.dashboard;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.Notification;
import com.telemedicine.common.entity.NotificationRepository;
import com.telemedicine.security.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/notifications")
public class NotificationController {

    @Autowired
    private NotificationRepository notificationRepository;

    @GetMapping
    public ResponseEntity<List<Notification>> getUserNotifications(@AuthenticationPrincipal UserDetailsImpl userDetails) {
        if (userDetails == null) return ResponseEntity.status(401).build();
        List<Notification> notifications = notificationRepository.findByUserIdOrderByCreatedAtDesc(userDetails.getId());
        return ResponseEntity.ok(notifications);
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<ApiResponse<String>> markAsRead(@PathVariable String id, @AuthenticationPrincipal UserDetailsImpl userDetails) {
        Notification notification = notificationRepository.findById(id).orElse(null);
        if (notification != null && notification.getUserId().equals(userDetails.getId())) {
            notification.setRead(true);
            notificationRepository.save(notification);
        }
        return ResponseEntity.ok(ApiResponse.<String>builder().success(true).message("Marked as read").build());
    }

    @PutMapping("/read-all")
    public ResponseEntity<ApiResponse<String>> markAllAsRead(@AuthenticationPrincipal UserDetailsImpl userDetails) {
        if (userDetails == null) return ResponseEntity.status(401).build();
        List<Notification> unread = notificationRepository.findByUserIdAndReadFalseOrderByCreatedAtDesc(userDetails.getId());
        unread.forEach(n -> n.setRead(true));
        notificationRepository.saveAll(unread);
        return ResponseEntity.ok(ApiResponse.<String>builder().success(true).message("All marked as read").build());
    }
}
