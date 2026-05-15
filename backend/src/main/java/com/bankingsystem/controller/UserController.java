package com.bankingsystem.controller;

import java.util.List;

import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.bankingsystem.dto.MessageResponse;
import com.bankingsystem.dto.StaffPasswordResetRequest;
import com.bankingsystem.dto.StaffSummaryResponse;
import com.bankingsystem.service.UserService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/staff")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<List<StaffSummaryResponse>> getAllStaff() {
        return ResponseEntity.ok(userService.getAllStaff());
    }

    @PutMapping("/staff/{userId}/password")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<MessageResponse> resetStaffPassword(@PathVariable Long userId, @Valid @RequestBody StaffPasswordResetRequest request) {
        return ResponseEntity.ok(userService.resetStaffPassword(userId, request.getPassword()));
    }
}
