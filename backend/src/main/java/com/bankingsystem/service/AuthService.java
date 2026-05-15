package com.bankingsystem.service;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.bankingsystem.dto.AuthRequest;
import com.bankingsystem.dto.AuthResponse;
import com.bankingsystem.dto.LoginRequest;
import com.bankingsystem.dto.LoginResponse;
import com.bankingsystem.dto.MessageResponse;
import com.bankingsystem.dto.OtpVerificationRequest;
import com.bankingsystem.model.Role;
import com.bankingsystem.model.User;
import com.bankingsystem.repository.UserRepository;
import com.bankingsystem.security.JwtService;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final StaffOtpService staffOtpService;

    public AuthService(UserRepository userRepository,
                       PasswordEncoder passwordEncoder,
                       AuthenticationManager authenticationManager,
                       JwtService jwtService,
                       StaffOtpService staffOtpService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
        this.staffOtpService = staffOtpService;
    }

    public AuthResponse signup(AuthRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        if (userRepository.existsByEmail(email)) {
            throw new RuntimeException("Email already registered");
        }

        User user = new User();
        user.setFullName(request.getFullName().trim());
        user.setEmail(email);
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setRole(Role.STAFF);

        User savedUser = userRepository.save(user);
        String token = jwtService.generateToken(buildUserDetails(savedUser));
        return buildResponse(savedUser, token);
    }

    public LoginResponse login(LoginRequest request) {
        String email = request.getEmail().trim().toLowerCase();
        authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(email, request.getPassword()));

        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("Invalid credentials"));

        if (user.getRole() == Role.STAFF) {
            String tempLoginToken = staffOtpService.createOtpChallenge(user);
            return LoginResponse.otpRequired(
                    "OTP sent to your email. Enter the code to continue.",
                    tempLoginToken,
                    user.getId(),
                    user.getFullName(),
                    user.getEmail(),
                    user.getRole()
            );
        }

        String token = jwtService.generateToken(buildUserDetails(user));
        return LoginResponse.authenticated(buildResponse(user, token));
    }

    public AuthResponse me(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        return buildResponse(user, null);
    }

    public AuthResponse verifyOtp(OtpVerificationRequest request) {
        String email = staffOtpService.consumeOtp(request.getTempLoginToken(), request.getOtp());
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new RuntimeException("User not found"));

        String token = jwtService.generateToken(buildUserDetails(user));
        return buildResponse(user, token);
    }

    public MessageResponse resendOtp(String tempLoginToken) {
        staffOtpService.resendOtp(tempLoginToken);
        return new MessageResponse("A new OTP has been sent to your email.");
    }

    private org.springframework.security.core.userdetails.UserDetails buildUserDetails(User user) {
        return org.springframework.security.core.userdetails.User.withUsername(user.getEmail())
                .password(user.getPassword())
                .roles(user.getRole().name())
                .build();
    }

    private AuthResponse buildResponse(User user, String token) {
        return new AuthResponse(token, user.getId(), user.getFullName(), user.getEmail(), user.getRole());
    }
}
