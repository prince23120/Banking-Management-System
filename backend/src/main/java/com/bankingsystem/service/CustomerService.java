package com.bankingsystem.service;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.stereotype.Service;

import com.bankingsystem.dto.CustomerRequest;
import com.bankingsystem.model.Customer;
import com.bankingsystem.repository.CustomerRepository;

@Service
public class CustomerService {

    private final CustomerRepository customerRepository;

    public CustomerService(CustomerRepository customerRepository) {
        this.customerRepository = customerRepository;
    }

    public Customer createCustomer(CustomerRequest request) {
        if (customerRepository.existsByEmail(request.getEmail().trim().toLowerCase())) {
            throw new RuntimeException("Customer email already exists");
        }

        Customer customer = new Customer();
        customer.setFullName(request.getFullName().trim());
        customer.setEmail(request.getEmail().trim().toLowerCase());
        customer.setPhoneNumber(request.getPhoneNumber().trim());
        customer.setAddress(request.getAddress());
        customer.setCreatedAt(LocalDateTime.now());

        return customerRepository.save(customer);
    }

    public List<Customer> getAllCustomers() {
        return customerRepository.findAll();
    }

    public Customer updateCustomer(Long customerId, CustomerRequest request) {
        Customer customer = customerRepository.findById(customerId)
                .orElseThrow(() -> new RuntimeException("Customer not found"));

        String normalizedEmail = request.getEmail().trim().toLowerCase();
        customerRepository.findByEmail(normalizedEmail)
                .filter(existing -> !existing.getId().equals(customerId))
                .ifPresent(existing -> {
                    throw new RuntimeException("Customer email already exists");
                });

        customer.setFullName(request.getFullName().trim());
        customer.setEmail(normalizedEmail);
        customer.setPhoneNumber(request.getPhoneNumber().trim());
        customer.setAddress(request.getAddress());

        return customerRepository.save(customer);
    }
}
