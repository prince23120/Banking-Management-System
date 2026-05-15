package com.bankingsystem.dto;

import com.bankingsystem.model.Role;
import com.bankingsystem.model.User;

public class StaffSummaryResponse {

    private Long id;
    private String fullName;
    private String email;
    private Role role;

    public static StaffSummaryResponse from(User user) {
        StaffSummaryResponse response = new StaffSummaryResponse();
        response.id = user.getId();
        response.fullName = user.getFullName();
        response.email = user.getEmail();
        response.role = user.getRole();
        return response;
    }

    public Long getId() {
        return id;
    }

    public String getFullName() {
        return fullName;
    }

    public String getEmail() {
        return email;
    }

    public Role getRole() {
        return role;
    }
}
