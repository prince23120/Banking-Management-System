package com.bankingsystem.dto;

import java.math.BigDecimal;

import com.bankingsystem.model.TransactionType;

import jakarta.validation.constraints.NotNull;

public class TransactionRequest {

    @NotNull
    private Long accountId;

    @NotNull
    private TransactionType type;

    @NotNull
    private BigDecimal amount;

    private String description;

    public Long getAccountId() {
        return accountId;
    }

    public void setAccountId(Long accountId) {
        this.accountId = accountId;
    }

    public TransactionType getType() {
        return type;
    }

    public void setType(TransactionType type) {
        this.type = type;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
}
