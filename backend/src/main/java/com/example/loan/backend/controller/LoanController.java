package com.example.loan.backend.controller;

import com.example.loan.backend.dto.LoanRequest;
import com.example.loan.backend.dto.LoanResponse;
import com.example.loan.backend.service.LoanCalculatorService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/loans")
public class LoanController {

    private final LoanCalculatorService calculatorService;

    public LoanController(LoanCalculatorService calculatorService) {
        this.calculatorService = calculatorService;
    }

    /** 計算還款表（不存資料庫）。 */
    @PostMapping("/schedule")
    public LoanResponse schedule(@Valid @RequestBody LoanRequest request) {
        return calculatorService.calculate(request);
    }
}
