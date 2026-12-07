package folti.shared.error;

import folti.shared.error.dto.ApiErrorDto;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

import java.util.Set;

@Slf4j
@RestControllerAdvice
public class ApiExceptionHandler {
  private static final String INVALID_REQUEST_MESSAGE = "Nieprawidłowe dane żądania.";
  private static final String SERVER_ERROR_MESSAGE = "Wystąpił błąd serwera.";
  private static final Set<Integer> PUBLIC_REASON_SERVER_STATUSES = Set.of(
    HttpStatus.BAD_GATEWAY.value(),
    HttpStatus.SERVICE_UNAVAILABLE.value()
  );

  @ExceptionHandler(MethodArgumentNotValidException.class)
  ResponseEntity<ApiErrorDto> handleValidation() {
    return build(HttpStatus.BAD_REQUEST.value(), INVALID_REQUEST_MESSAGE);
  }

  @ExceptionHandler(ResponseStatusException.class)
  ResponseEntity<ApiErrorDto> handleResponseStatus(ResponseStatusException e) {
    var status = e.getStatusCode().value();
    var hasReason = e.getReason() != null && !e.getReason().isBlank();
    if (e.getStatusCode().is5xxServerError()) {
      log.error("Błąd serwera podczas obsługi żądania.", e);
      var exposeReason = hasReason && PUBLIC_REASON_SERVER_STATUSES.contains(status);
      return build(status, exposeReason ? e.getReason() : SERVER_ERROR_MESSAGE);
    }
    return build(status, hasReason ? e.getReason() : defaultMessage(status));
  }

  @ExceptionHandler(HttpMessageNotReadableException.class)
  ResponseEntity<ApiErrorDto> handleNotReadable(HttpMessageNotReadableException e) {
    return build(HttpStatus.BAD_REQUEST.value(), INVALID_REQUEST_MESSAGE);
  }

  @ExceptionHandler(MethodArgumentTypeMismatchException.class)
  ResponseEntity<ApiErrorDto> handleTypeMismatch(MethodArgumentTypeMismatchException e) {
    return build(HttpStatus.BAD_REQUEST.value(), INVALID_REQUEST_MESSAGE);
  }

  private ResponseEntity<ApiErrorDto> build(int status, String message) {
    return ResponseEntity.status(status).body(new ApiErrorDto(status, message));
  }

  private String defaultMessage(int status) {
    return switch (status) {
      case 401, 403 -> "Brak dostępu.";
      case 404 -> "Nie znaleziono.";
      case 409 -> "Konflikt danych.";
      case 400 -> INVALID_REQUEST_MESSAGE;
      default -> "Nie udało się przetworzyć żądania.";
    };
  }
}
