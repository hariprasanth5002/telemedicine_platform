package com.telemedicine.security;

import com.telemedicine.common.entity.User;
import com.telemedicine.common.entity.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserDetailsServiceImpl implements UserDetailsService {
    
    @Autowired
    UserRepository userRepository;

    @Override
    @Transactional
    public UserDetails loadUserByUsername(String identifier) throws UsernameNotFoundException {
        // Identifier can be permanent patientId (PAT-XXXXXXXX), email, or mobile
        User user = userRepository.findByPatientId(identifier)
                .orElseGet(() -> userRepository.findByEmail(identifier)
                        .orElseGet(() -> userRepository.findByMobile(identifier)
                                .orElseThrow(() -> new UsernameNotFoundException("User Not Found with identifier: " + identifier))));

        return UserDetailsImpl.build(user);
    }
}
