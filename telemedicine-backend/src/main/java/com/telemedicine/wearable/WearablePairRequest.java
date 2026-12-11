package com.telemedicine.wearable;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class WearablePairRequest {

    @NotBlank(message = "Pairing token is required")
    private String pairingToken;

    @NotBlank(message = "Device name is required")
    @Size(max = 100, message = "Device name must be 100 characters or fewer")
    private String deviceName;
}
