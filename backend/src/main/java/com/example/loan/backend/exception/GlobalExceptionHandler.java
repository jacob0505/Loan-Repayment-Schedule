package com.example.loan.backend.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 把錯誤轉成 400 JSON。
 * 每個錯誤都帶 code，前端依使用者選的語言翻譯；error / fields 是英文備用說明。
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidation(MethodArgumentNotValidException ex) {
        Map<String, String> fields = new LinkedHashMap<>();
        Map<String, String> fieldCodes = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors().forEach(e -> {
            fields.putIfAbsent(e.getField(), e.getDefaultMessage());
            fieldCodes.putIfAbsent(e.getField(), e.getCode()); // 例如 NotNull、Positive、Min
        });

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("code", "VALIDATION");
        body.put("error", "Invalid input");
        body.put("fields", fields);
        body.put("fieldCodes", fieldCodes);
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(body);
    }

    @ExceptionHandler(InvalidLoanException.class)
    public ResponseEntity<Map<String, Object>> handleInvalidLoan(InvalidLoanException ex) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("code", ex.getCode());
        body.put("error", ex.getMessage());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(body);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, Object>> handleIllegalArgument(IllegalArgumentException ex) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("code", "BAD_REQUEST");
        body.put("error", ex.getMessage());
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(body);
    }
}
