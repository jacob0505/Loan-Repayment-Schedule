package com.example.loan.backend.exception;

/**
 * 業務規則不符（例如首期 >= 車價）。
 * code 是給前端用的穩定代碼，前端依使用者語言翻譯；message 只是備用的英文說明。
 */
public class InvalidLoanException extends IllegalArgumentException {

    private final String code;

    public InvalidLoanException(String code, String message) {
        super(message);
        this.code = code;
    }

    public String getCode() {
        return code;
    }
}
