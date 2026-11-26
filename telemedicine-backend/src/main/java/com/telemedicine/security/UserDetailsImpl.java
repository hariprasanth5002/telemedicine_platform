package com.telemedicine.security;

import com.telemedicine.common.entity.Role;
import com.telemedicine.common.entity.User;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;

public class UserDetailsImpl implements UserDetails {
    private String id;
    private String username;
    private String password;
    private Role role;
    private Collection<? extends GrantedAuthority> authorities;

    public UserDetailsImpl(String id, String username, String password, Role role,
                           Collection<? extends GrantedAuthority> authorities) {
        this.id = id;
        this.username = username;
        this.password = password;
        this.role = role;
        this.authorities = authorities;
    }

    public static UserDetailsImpl build(User user) {
        List<GrantedAuthority> authorities = List.of(new SimpleGrantedAuthority("ROLE_" + user.getRole().name()));

        // Use email → mobile → patientId → mongoId as identifier (username)
        // Patients registered offline may have no email/mobile at sync time
        String identifier = null;
        if (user.getEmail() != null && !user.getEmail().isEmpty()) {
            identifier = user.getEmail();
        } else if (user.getMobile() != null && !user.getMobile().isEmpty()) {
            identifier = user.getMobile();
        } else if (user.getPatientId() != null && !user.getPatientId().isEmpty()) {
            identifier = user.getPatientId();
        } else {
            identifier = user.getId(); // last resort: MongoDB _id
        }

        return new UserDetailsImpl(
                user.getId(),
                identifier,
                user.getPassword() != null ? user.getPassword() : "",
                user.getRole(),
                authorities);
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return authorities;
    }

    public String getId() {
        return id;
    }

    public Role getRole() {
        return role;
    }

    @Override
    public String getPassword() {
        return password;
    }

    @Override
    public String getUsername() {
        return username;
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        return true;
    }
}
