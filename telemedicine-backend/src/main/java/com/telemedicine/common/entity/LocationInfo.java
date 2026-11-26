package com.telemedicine.common.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Reusable embedded location object.
 * Used for:
 *   - Patient's permanent home location (in RoleSpecificDetails)
 *   - Visit-time address snapshot (in Appointment and HealthWorkerVisit)
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class LocationInfo {

    /** Human-readable full address (auto-filled by reverse-geocode or entered manually) */
    private String fullAddress;

    /** WGS-84 latitude  (required for map features) */
    private Double latitude;

    /** WGS-84 longitude (required for map features) */
    private Double longitude;

    /** Optional landmark near the location */
    private String landmark;

    /** Village / locality name */
    private String village;

    /** City / town name */
    private String city;

    /** District name */
    private String district;

    /** State name */
    private String state;

    /** PIN code (6 digits for India) */
    private String pincode;

    // ── Validation helpers ────────────────────────────────────────────────────

    /**
     * Returns true if coordinates are present and within valid ranges.
     * Latitude must be in [-90, 90]; Longitude in [-180, 180].
     */
    public boolean hasValidCoordinates() {
        return latitude != null && longitude != null
                && latitude >= -90 && latitude <= 90
                && longitude >= -180 && longitude <= 180;
    }

    /**
     * Returns true if the location has at minimum a non-blank full address.
     */
    public boolean hasAddress() {
        return fullAddress != null && !fullAddress.isBlank();
    }

    /**
     * Returns true if this location is considered complete enough to store
     * against an appointment/visit (needs address AND valid coordinates).
     */
    public boolean isComplete() {
        return hasAddress() && hasValidCoordinates();
    }

    /**
     * Builds a short display string (used in legacy {@code patientAddress} field).
     */
    public String toDisplayAddress() {
        if (fullAddress != null && !fullAddress.isBlank()) return fullAddress;
        StringBuilder sb = new StringBuilder();
        if (village != null && !village.isBlank()) sb.append(village).append(", ");
        if (city != null && !city.isBlank())       sb.append(city).append(", ");
        if (district != null && !district.isBlank()) sb.append(district).append(", ");
        if (state != null && !state.isBlank())     sb.append(state);
        if (pincode != null && !pincode.isBlank()) sb.append(" - ").append(pincode);
        return sb.toString().trim().replaceAll(",\\s*$", "");
    }
}
