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
public class SyncPushResponse {
    @Builder.Default
    private boolean success = true;
    @Builder.Default
    private List<SyncResultItem> successful = new ArrayList<>();
    @Builder.Default
    private List<SyncResultItem> failed = new ArrayList<>();
    @Builder.Default
    private List<SyncResultItem> conflicts = new ArrayList<>();
}
