package com.example.loan.backend.dto;

import java.math.BigDecimal;
import java.util.List;

/** 計算結果：摘要 + 完整還款表。 */
public record LoanResponse(
        BigDecimal loanAmount,
        BigDecimal monthlyPayment,
        BigDecimal totalInterest,
        BigDecimal totalPayment,
        List<ScheduleRow> schedule
) {
}
