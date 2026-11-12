package com.rainbowforest.paymentservice.api;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import javax.servlet.http.HttpServletRequest;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.NoSuchElementException;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiError> handleValidation(MethodArgumentNotValidException ex, HttpServletRequest req) {
        Map<String, Object> details = new LinkedHashMap<>();
        Map<String, String> fieldErrors = new LinkedHashMap<>();
        for (FieldError fe : ex.getBindingResult().getFieldErrors()) {
            if (!fieldErrors.containsKey(fe.getField())) {
                fieldErrors.put(fe.getField(), fe.getDefaultMessage());
            }
        }
        details.put("fieldErrors", fieldErrors);
        ApiError body = ApiError.of("VALIDATION", "Thông tin thanh toán không hợp lệ", 400, req.getRequestURI(), details);
        return new ResponseEntity<>(body, HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(NoSuchElementException.class)
    public ResponseEntity<ApiError> handleNotFound(NoSuchElementException ex, HttpServletRequest req) {
        String msg = ex.getMessage() != null ? ex.getMessage() : "Không tìm thấy giao dịch thanh toán";
        ApiError body = ApiError.of("NOT_FOUND", msg, 404, req.getRequestURI(), null);
        return new ResponseEntity<>(body, HttpStatus.NOT_FOUND);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiError> handleBadRequest(IllegalArgumentException ex, HttpServletRequest req) {
        String msg = ex.getMessage() != null ? ex.getMessage() : "Yêu cầu thanh toán không hợp lệ";
        log.warn("[payment-service] IllegalArgumentException tại {}: {}", req.getRequestURI(), msg);
        ApiError body = ApiError.of("BAD_REQUEST", msg, 400, req.getRequestURI(), null);
        return new ResponseEntity<>(body, HttpStatus.BAD_REQUEST);
    }

    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<ApiError> handleConflict(IllegalStateException ex, HttpServletRequest req) {
        String msg = ex.getMessage() != null ? ex.getMessage() : "Trạng thái giao dịch không hợp lệ";
        log.warn("[payment-service] IllegalStateException tại {}: {}", req.getRequestURI(), msg);
        ApiError body = ApiError.of("CONFLICT", msg, 409, req.getRequestURI(), null);
        return new ResponseEntity<>(body, HttpStatus.CONFLICT);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiError> handleGeneral(Exception ex, HttpServletRequest req) {
        log.error("[payment-service] Lỗi hệ thống thanh toán tại {}: {}", req.getRequestURI(), ex.getMessage(), ex);
        ApiError body = ApiError.of("PAYMENT_INTERNAL_ERROR", "Lỗi xử lý cổng thanh toán, vui lòng thử lại.", 500, req.getRequestURI(), null);
        return new ResponseEntity<>(body, HttpStatus.INTERNAL_SERVER_ERROR);
    }
}

