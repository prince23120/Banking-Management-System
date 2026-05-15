package com.bankingsystem.service;

import java.util.List;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.bankingsystem.dto.MessageResponse;
import com.bankingsystem.dto.StaffSummaryResponse;
import com.bankingsystem.model.Role;
import com.bankingsystem.model.User;
import com.bankingsystem.repository.UserRepository;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    public List<StaffSummaryResponse> getAllStaff() {
        return userRepository.findAllByRoleOrderByFullNameAsc(Role.STAFF).stream()
                .map(StaffSummaryResponse::from)
                .toList();
    }

    public MessageResponse resetStaffPassword(Long userId, String password) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("Staff member not found"));

        if (user.getRole() != Role.STAFF) {
            throw new RuntimeException("Only staff passwords can be reset here");
        }

        user.setPassword(passwordEncoder.encode(password.trim()));
        userRepository.save(user);
        return new MessageResponse("Staff password reset successfully");
    }
}
