package com.telemedicine.sync;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.security.UserDetailsImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.ResponseEntity;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
public class SyncControllerTest {

    @Mock
    private SyncService syncService;

    @InjectMocks
    private SyncController syncController;

    private UserDetailsImpl userDetails;

    @BeforeEach
    void setUp() {
        userDetails = new UserDetailsImpl(
                "user-1",
                "test@test.com",
                "pwd",
                com.telemedicine.common.entity.Role.HEALTH_WORKER,
                List.of(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_HEALTH_WORKER"))
        );
    }

    @Test
    void testHealthCheck() {
        ResponseEntity<Map<String, Object>> res = syncController.healthCheck();
        assertEquals(200, res.getStatusCode().value());
        assertNotNull(res.getBody());
        assertEquals("UP", res.getBody().get("status"));
        assertEquals("telemedicine-sync-api", res.getBody().get("service"));
    }

    @Test
    void testPushSync_Success() {
        SyncPushResponse mockResponse = SyncPushResponse.builder()
                .success(true)
                .successful(List.of(SyncResultItem.builder().operationId("op-1").status("SUCCESS").build()))
                .build();

        when(syncService.processSyncPush(any(SyncPushRequest.class), any())).thenReturn(mockResponse);

        SyncPushRequest req = SyncPushRequest.builder()
                .deviceId("device-1")
                .operations(List.of(SyncOperationDto.builder().operationId("op-1").build()))
                .build();

        ResponseEntity<ApiResponse<SyncPushResponse>> res = syncController.pushSync(req, userDetails);
        assertEquals(200, res.getStatusCode().value());
        assertTrue(res.getBody().isSuccess());
        assertEquals(1, res.getBody().getData().getSuccessful().size());
    }

    @Test
    void testPushSync_Unauthorized() {
        SyncPushRequest req = SyncPushRequest.builder().deviceId("device-1").build();
        ResponseEntity<ApiResponse<SyncPushResponse>> res = syncController.pushSync(req, null);
        assertEquals(401, res.getStatusCode().value());
        assertFalse(res.getBody().isSuccess());
    }
}
