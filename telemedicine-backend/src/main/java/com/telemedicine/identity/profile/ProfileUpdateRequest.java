package com.telemedicine.identity.profile;

import com.telemedicine.common.entity.RoleSpecificDetails;
import lombok.Data;

@Data
public class ProfileUpdateRequest {
    private String fullName;
    private String mobile;
    private RoleSpecificDetails roleSpecificDetails;
}
