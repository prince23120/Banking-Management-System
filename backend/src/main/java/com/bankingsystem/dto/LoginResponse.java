package com.bankingsystem.dto;

import com.bankingsystem.model.Role;

public class LoginResponse {

    private boolean requiresOtp;
    private String message;
    private String tempLoginToken;
    private Long userId;
    private String fullName;
    private String email;
    private Role role;
    private String token;

    public static LoginResponse otpRequired(String message, String tempLoginToken, Long userId, String fullName, String email, Role role) {
        LoginResponse response = new LoginResponse();
        response.requiresOtp = true;
        response.message = message;
        response.tempLoginToken = tempLoginToken;
        response.userId = userId;
        response.fullName = fullName;
        response.email = email;
        response.role = role;
        return response;
    }

    public static LoginResponse authenticated(AuthResponse authResponse) {
        LoginResponse response = new LoginResponse();
        response.requiresOtp = false;
        response.message = "Login successful";
        response.tempLoginToken = null;
        response.userId = authResponse.getUserId();
        response.fullName = authResponse.getFullName();
        response.email = authResponse.getEmail();
        response.role = authResponse.getRole();
        response.token = authResponse.getToken();
        return response;
    }

    public boolean isRequiresOtp() {
        return requiresOtp;
    }

    public String getMessage() {
        return message;
    }

    public String getTempLoginToken() {
        return tempLoginToken;
    }

    public Long getUserId() {
        return userId;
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

    public String getToken() {
        return token;
    }
}
