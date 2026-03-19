package com.bankingsystem.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.bankingsystem.model.Customer;

public interface CustomerRepository extends JpaRepository<Customer, Long> {
    boolean existsByEmail(String email);
}
