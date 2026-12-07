package com.example.loan.backend.service;

import com.example.loan.backend.dto.LoanRequest;
import com.example.loan.backend.dto.LoanResponse;
import com.example.loan.backend.dto.ScheduleRow;
import com.example.loan.backend.exception.InvalidLoanException;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class LoanCalculatorServiceTest {

    private final LoanCalculatorService service = new LoanCalculatorService();

    private LoanRequest req(String price, String down, String rate, int months) {
        return new LoanRequest(new BigDecimal(price), new BigDecimal(down), new BigDecimal(rate), months);
    }

    private void assertMoney(String expected, BigDecimal actual) {
        assertEquals(0, new BigDecimal(expected).compareTo(actual),
                "expected " + expected + " but was " + actual);
    }

    @Test
    void monthlyPaymentMatchesExcelPmt() {
        // Excel: =PMT(5%/12, 60, -100000) = 1887.12
        LoanResponse res = service.calculate(req("120000", "20000", "5", 60));
        assertMoney("100000", res.loanAmount());
        assertMoney("1887.12", res.monthlyPayment());
    }

    @Test
    void firstRowIsCorrect() {
        LoanResponse res = service.calculate(req("120000", "20000", "5", 60));
        ScheduleRow first = res.schedule().get(0);
        assertEquals(1, first.period());
        assertMoney("416.67", first.interest());    // 100000 * 5% / 12
        assertMoney("1470.45", first.principal());  // 1887.12 - 416.67
        assertMoney("98529.55", first.balance());
    }

    @Test
    void lastRowClearsBalanceToZero() {
        LoanResponse res = service.calculate(req("120000", "20000", "5", 60));
        assertEquals(60, res.schedule().size());
        ScheduleRow last = res.schedule().get(59);
        assertMoney("0", last.balance());
        assertMoney("1887.43", last.payment()); // 最後一期吸收尾數
    }

    @Test
    void totalsAreConsistent() {
        LoanResponse res = service.calculate(req("120000", "20000", "5", 60));
        assertMoney("13227.51", res.totalInterest());
        assertMoney("113227.51", res.totalPayment());
        BigDecimal sumPrincipal = res.schedule().stream()
                .map(ScheduleRow::principal).reduce(BigDecimal.ZERO, BigDecimal::add);
        assertMoney("100000", sumPrincipal);
    }

    @Test
    void zeroInterestSplitsEvenly() {
        LoanResponse res = service.calculate(req("15000", "3000", "0", 12));
        assertMoney("1000", res.monthlyPayment());
        assertMoney("0", res.totalInterest());
        assertMoney("0", res.schedule().get(11).balance());
    }

    @Test
    void downPaymentNotLessThanPriceIsRejected() {
        InvalidLoanException ex = assertThrows(InvalidLoanException.class,
                () -> service.calculate(req("100000", "100000", "5", 60)));
        assertEquals("DOWN_PAYMENT_TOO_HIGH", ex.getCode());
    }
}
