package com.example.loan.backend.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;

import java.math.BigDecimal;

/**
 * 計算還款表的輸入。
 * annualInterestRate 用百分比表示，例如 3.5 代表 3.5% 年利率。
 */
public record LoanRequest(
        @NotNull(message = "Car price is required")
        @Positive(message = "Car price must be greater than 0")
        BigDecimal carPrice,

        @NotNull(message = "Down payment is required")
        @PositiveOrZero(message = "Down payment cannot be negative")
        BigDecimal downPayment,

        @NotNull(message = "Interest rate is required")
        @PositiveOrZero(message = "Interest rate cannot be negative")
        @DecimalMax(value = "100", message = "Interest rate cannot exceed 100%")
        BigDecimal annualInterestRate,

        @NotNull(message = "Loan term is required")
        @Min(value = 1, message = "Loan term must be at least 1 month")
        @Max(value = 600, message = "Loan term cannot exceed 600 months")
        Integer termMonths
) {
}
