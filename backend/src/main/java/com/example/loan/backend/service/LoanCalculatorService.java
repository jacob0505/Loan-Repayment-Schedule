package com.example.loan.backend.service;

import com.example.loan.backend.dto.LoanRequest;
import com.example.loan.backend.dto.LoanResponse;
import com.example.loan.backend.dto.ScheduleRow;
import com.example.loan.backend.exception.InvalidLoanException;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.MathContext;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;

/**
 * 車貸還款計算（Reducing Balance / 等額本息）。
 *
 * 月利率 r = 年利率% / 12 / 100
 * 月供   = L * r * (1+r)^n / ((1+r)^n - 1)
 * 每月利息 = 期初結餘 * r
 * 每月本金 = 月供 - 利息
 */
@Service
public class LoanCalculatorService {

    private static final MathContext MC = new MathContext(20, RoundingMode.HALF_UP);
    private static final BigDecimal MONTHS_X_PERCENT = BigDecimal.valueOf(1200);

    public LoanResponse calculate(LoanRequest request) {
        BigDecimal loanAmount = request.carPrice().subtract(request.downPayment());
        if (loanAmount.signum() <= 0) {
            throw new InvalidLoanException("DOWN_PAYMENT_TOO_HIGH",
                    "Down payment must be less than the car price");
        }

        int months = request.termMonths();
        BigDecimal monthlyRate = request.annualInterestRate().divide(MONTHS_X_PERCENT, MC);
        BigDecimal payment = monthlyPayment(loanAmount, monthlyRate, months);

        List<ScheduleRow> rows = new ArrayList<>(months);
        BigDecimal balance = loanAmount;
        BigDecimal totalInterest = BigDecimal.ZERO;
        BigDecimal totalPayment = BigDecimal.ZERO;

        for (int period = 1; period <= months; period++) {
            BigDecimal interest = balance.multiply(monthlyRate).setScale(2, RoundingMode.HALF_UP);
            BigDecimal principal = payment.subtract(interest);
            BigDecimal paid = payment;

            // 最後一期：還清所有結餘，吸收四捨五入的尾數
            if (period == months) {
                principal = balance;
                paid = principal.add(interest);
            }

            balance = balance.subtract(principal);
            totalInterest = totalInterest.add(interest);
            totalPayment = totalPayment.add(paid);
            rows.add(new ScheduleRow(period, paid, principal, interest, balance));
        }

        return new LoanResponse(loanAmount, payment, totalInterest, totalPayment, rows);
    }

    private BigDecimal monthlyPayment(BigDecimal loan, BigDecimal r, int n) {
        // 0% 利率：避免除以 0，直接平均分攤
        if (r.signum() == 0) {
            return loan.divide(BigDecimal.valueOf(n), 2, RoundingMode.HALF_UP);
        }
        BigDecimal factor = BigDecimal.ONE.add(r).pow(n, MC);
        return loan.multiply(r).multiply(factor)
                .divide(factor.subtract(BigDecimal.ONE), 2, RoundingMode.HALF_UP);
    }
}
