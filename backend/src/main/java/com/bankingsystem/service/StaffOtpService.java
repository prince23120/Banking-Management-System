package com.bankingsystem.service;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

import com.bankingsystem.model.User;

@Service
public class StaffOtpService {

    private static final Logger logger = LoggerFactory.getLogger(StaffOtpService.class);
    private static final int OTP_EXPIRY_MINUTES = 5;

    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final SecureRandom secureRandom = new SecureRandom();
    private final Map<String, OtpSession> otpSessions = new ConcurrentHashMap<>();

    public StaffOtpService(ObjectProvider<JavaMailSender> mailSenderProvider) {
        this.mailSenderProvider = mailSenderProvider;
    }

    public String createOtpChallenge(User user) {
        String sessionToken = UUID.randomUUID().toString();
        String otpCode = generateOtp();
        otpSessions.put(sessionToken, new OtpSession(user.getEmail(), otpCode, LocalDateTime.now().plusMinutes(OTP_EXPIRY_MINUTES)));
        sendOtpEmail(user.getEmail(), otpCode);
        return sessionToken;
    }

    public void resendOtp(String sessionToken) {
        OtpSession session = getValidSession(sessionToken);
        String otpCode = generateOtp();
        otpSessions.put(sessionToken, new OtpSession(session.email(), otpCode, LocalDateTime.now().plusMinutes(OTP_EXPIRY_MINUTES)));
        sendOtpEmail(session.email(), otpCode);
    }

    public String consumeOtp(String sessionToken, String otp) {
        OtpSession session = getValidSession(sessionToken);
        if (!session.otp().equals(otp.trim())) {
            throw new RuntimeException("Invalid OTP");
        }
        otpSessions.remove(sessionToken);
        return session.email();
    }

    private OtpSession getValidSession(String sessionToken) {
        OtpSession session = otpSessions.get(sessionToken);
        if (session == null) {
            throw new RuntimeException("OTP session not found. Please login again.");
        }
        if (session.expiresAt().isBefore(LocalDateTime.now())) {
            otpSessions.remove(sessionToken);
            throw new RuntimeException("OTP expired. Please request a new code.");
        }
        return session;
    }

    private String generateOtp() {
        return String.format("%06d", secureRandom.nextInt(1_000_000));
    }

    private void sendOtpEmail(String email, String otpCode) {
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (mailSender != null) {
            try {
                SimpleMailMessage message = new SimpleMailMessage();
                message.setTo(email);
                message.setSubject("Your Banking Management OTP");
                message.setText("Your OTP is " + otpCode + ". It will expire in " + OTP_EXPIRY_MINUTES + " minutes.");
                mailSender.send(message);
                return;
            } catch (MailException ex) {
                logger.warn("Email OTP delivery failed for {}. Falling back to console OTP. Reason: {}", email, ex.getMessage());
            }
        }

        logger.warn("OTP for {} is {}", email, otpCode);
    }

    private record OtpSession(String email, String otp, LocalDateTime expiresAt) {}
}
