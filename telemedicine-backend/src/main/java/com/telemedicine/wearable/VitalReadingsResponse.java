package com.telemedicine.wearable;

import lombok.Builder;
import lombok.Data;
import java.util.List;

@Data @Builder
public class VitalReadingsResponse {
    private List<VitalReading> readings;
    private long count;
}
