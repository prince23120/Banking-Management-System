package com.bankingsystem.service;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;

import com.bankingsystem.dto.AccountRequest;
import com.bankingsystem.dto.AccountStatusUpdateRequest;
import com.bankingsystem.model.Account;
import com.bankingsystem.model.Customer;
import com.bankingsystem.repository.AccountRepository;
import com.bankingsystem.repository.CustomerRepository;
import com.bankingsystem.repository.TransactionRepository;

@Service
public class AccountService {

    private final AccountRepository accountRepository;
    private final CustomerRepository customerRepository;
    private final TransactionRepository transactionRepository;

    public AccountService(AccountRepository accountRepository,
                          CustomerRepository customerRepository,
                          TransactionRepository transactionRepository) {
        this.accountRepository = accountRepository;
        this.customerRepository = customerRepository;
        this.transactionRepository = transactionRepository;
    }

    public Account createAccount(AccountRequest request) {
        Customer customer = customerRepository.findById(request.getCustomerId())
                .orElseThrow(() -> new RuntimeException("Customer not found"));
        String normalizedType = request.getAccountType().trim().toUpperCase();

        if (accountRepository.existsByCustomerIdAndAccountType(customer.getId(), normalizedType)) {
            throw new RuntimeException("Account already exists");
        }

        BigDecimal openingBalance = request.getOpeningBalance();
        if (openingBalance.compareTo(BigDecimal.ZERO) < 0) {
            throw new RuntimeException("Opening balance cannot be negative");
        }

        Account account = new Account();
        account.setAccountNumber(generateAccountNumber());
        account.setAccountType(normalizedType);
        account.setBalance(openingBalance);
        account.setStatus("ACTIVE");
        account.setCustomer(customer);
        account.setCreatedAt(LocalDateTime.now());

        return accountRepository.save(account);
    }

    public List<Account> getAllAccounts() {
        return accountRepository.findAll();
    }

    public List<Account> getAccountsByCustomer(Long customerId) {
        return accountRepository.findByCustomerId(customerId);
    }

    public void deleteAccount(Long accountId) {
        Account account = accountRepository.findById(accountId)
                .orElseThrow(() -> new RuntimeException("Account not found"));

        if (transactionRepository.existsByAccountId(accountId)) {
            throw new RuntimeException("Cannot delete account with transactions");
        }

        accountRepository.delete(account);
    }

    public Account updateAccountStatus(Long accountId, AccountStatusUpdateRequest request) {
        Account account = accountRepository.findById(accountId)
                .orElseThrow(() -> new RuntimeException("Account not found"));

        String normalizedStatus = request.getStatus().trim().toUpperCase();
        if (!normalizedStatus.equals("ACTIVE") && !normalizedStatus.equals("FROZEN") && !normalizedStatus.equals("CLOSED")) {
            throw new RuntimeException("Invalid account status");
        }

        account.setStatus(normalizedStatus);
        return accountRepository.save(account);
    }

    private String generateAccountNumber() {
        return "AC" + UUID.randomUUID().toString().replace("-", "").substring(0, 10).toUpperCase();
    }
}
