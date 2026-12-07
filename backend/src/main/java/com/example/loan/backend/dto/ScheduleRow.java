package com.example.loan.backend.dto;

import java.math.BigDecimal;

/** 還款表的一行（一個月）。 */
public record ScheduleRow(
        int period,
        BigDecimal payment,
        BigDecimal principal,
        BigDecimal interest,
        BigDecimal balance
) {
}
