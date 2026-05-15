package com.bankingsystem.dto;

import jakarta.validation.constraints.NotBlank;

public class OtpResendRequest {

    @NotBlank
    private String tempLoginToken;

    public String getTempLoginToken() {
        return tempLoginToken;
    }

    public void setTempLoginToken(String tempLoginToken) {
        this.tempLoginToken = tempLoginToken;
    }
}
