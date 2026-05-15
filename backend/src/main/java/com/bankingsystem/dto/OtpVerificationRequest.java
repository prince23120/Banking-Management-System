package com.bankingsystem.dto;

import jakarta.validation.constraints.NotBlank;

public class OtpVerificationRequest {

    @NotBlank
    private String tempLoginToken;

    @NotBlank
    private String otp;

    public String getTempLoginToken() {
        return tempLoginToken;
    }

    public void setTempLoginToken(String tempLoginToken) {
        this.tempLoginToken = tempLoginToken;
    }

    public String getOtp() {
        return otp;
    }

    public void setOtp(String otp) {
        this.otp = otp;
    }
}
