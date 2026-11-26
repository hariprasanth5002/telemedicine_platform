package com.telemedicine.sync;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SyncPushRequest {
    private String deviceId;
    @Builder.Default
    private List<SyncOperationDto> operations = new ArrayList<>();
}
