package folti.shared.error;

import folti.shared.error.dto.ApiFieldErrorDto;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.core.MethodParameter;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.mock.http.MockHttpInputMessage;
import org.springframework.validation.BeanPropertyBindingResult;
import org.springframework.validation.FieldError;
import org.springframework.validation.ObjectError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

import static org.assertj.core.api.Assertions.assertThat;

class ApiExceptionHandlerUnitTest {
  private final ApiExceptionHandler handler = new ApiExceptionHandler();

  @SuppressWarnings("unused")
  void target(Object dto) {}

  private MethodArgumentNotValidException exceptionWith(BeanPropertyBindingResult result) throws Exception {
    var parameter = new MethodParameter(getClass().getDeclaredMethod("target", Object.class), 0);
    return new MethodArgumentNotValidException(parameter, result);
  }

  @Test
  void sortsFieldErrorsByNameAndPutsGlobalErrorsLast() throws Exception {
    var result = new BeanPropertyBindingResult(new Object(), "dto");
    result.addError(new ObjectError("dto", "Global error."));
    result.addError(new FieldError("dto", "name", "Name error."));
    result.addError(new FieldError("dto", "amount", "Amount error B."));
    result.addError(new FieldError("dto", "amount", "Amount error A."));

    var response = handler.handleValidation(exceptionWith(result));

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    assertThat(response.getBody()).isNotNull();
    assertThat(response.getBody().status()).isEqualTo(400);
    assertThat(response.getBody().message()).isEqualTo("Amount error A.");
    assertThat(response.getBody().errors()).containsExactly(
      new ApiFieldErrorDto("amount", "Amount error A."),
      new ApiFieldErrorDto("amount", "Amount error B."),
      new ApiFieldErrorDto("name", "Name error."),
      new ApiFieldErrorDto("dto", "Global error.")
    );
  }

  @Test
  void usesGlobalErrorMessageWhenNoFieldErrors() throws Exception {
    var result = new BeanPropertyBindingResult(new Object(), "dto");
    result.addError(new ObjectError("dto", "Global error."));

    var response = handler.handleValidation(exceptionWith(result));

    assertThat(response.getBody()).isNotNull();
    assertThat(response.getBody().message()).isEqualTo("Global error.");
  }

  @Test
  void usesDefaultMessageWhenErrorHasNoMessage() throws Exception {
    var result = new BeanPropertyBindingResult(new Object(), "dto");
    result.addError(new FieldError("dto", "name", null));

    var response = handler.handleValidation(exceptionWith(result));

    assertThat(response.getBody()).isNotNull();
    assertThat(response.getBody().message()).isEqualTo("Nieprawidłowe dane żądania.");
    assertThat(response.getBody().errors()).containsExactly(new ApiFieldErrorDto("name", "Nieprawidłowe dane żądania."));
  }

  @Test
  void usesDefaultMessageWhenNoErrors() throws Exception {
    var response = handler.handleValidation(exceptionWith(new BeanPropertyBindingResult(new Object(), "dto")));

    assertThat(response.getBody()).isNotNull();
    assertThat(response.getBody().message()).isEqualTo("Nieprawidłowe dane żądania.");
    assertThat(response.getBody().errors()).isEmpty();
  }

  @Test
  void mapsResponseStatusExceptionToStatusAndReason() {
    var response = handler.handleResponseStatus(new ResponseStatusException(HttpStatus.CONFLICT, "Conflict reason."));

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
    assertThat(response.getBody()).isNotNull();
    assertThat(response.getBody().status()).isEqualTo(409);
    assertThat(response.getBody().message()).isEqualTo("Conflict reason.");
    assertThat(response.getBody().errors()).isEmpty();
  }

  @Test
  void mapsNotReadableExceptionToBadRequest() {
    var response = handler.handleNotReadable(
      new HttpMessageNotReadableException("broken", new MockHttpInputMessage(new byte[0]))
    );

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    assertThat(response.getBody()).isNotNull();
    assertThat(response.getBody().message()).isEqualTo("Nieprawidłowe dane żądania.");
    assertThat(response.getBody().errors()).isEmpty();
  }

  @Test
  void usesDefaultMessageWhenNotFoundHasNoReason() {
    var response = handler.handleResponseStatus(new ResponseStatusException(HttpStatus.NOT_FOUND));

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    assertThat(response.getBody()).isNotNull();
    assertThat(response.getBody().status()).isEqualTo(404);
    assertThat(response.getBody().message()).isEqualTo("Nie znaleziono.");
  }

  @ParameterizedTest
  @CsvSource({
    "400, Nieprawidłowe dane żądania.",
    "401, Brak dostępu.",
    "403, Brak dostępu.",
    "409, Konflikt danych.",
    "422, Nie udało się przetworzyć żądania."
  })
  void usesDefaultMessageForClientErrorsWithoutReason(int status, String message) {
    var response = handler.handleResponseStatus(new ResponseStatusException(HttpStatusCode.valueOf(status)));

    assertThat(response.getBody()).isNotNull();
    assertThat(response.getBody().status()).isEqualTo(status);
    assertThat(response.getBody().message()).isEqualTo(message);
  }

  @ParameterizedTest
  @CsvSource({
    "502, Nie udało się skategoryzować listy.",
    "503, Usługa jest chwilowo niedostępna."
  })
  void exposesReasonOfBadGatewayAndServiceUnavailable(int status, String reason) {
    var response = handler.handleResponseStatus(new ResponseStatusException(HttpStatusCode.valueOf(status), reason));

    assertThat(response.getStatusCode().value()).isEqualTo(status);
    assertThat(response.getBody()).isNotNull();
    assertThat(response.getBody().status()).isEqualTo(status);
    assertThat(response.getBody().message()).isEqualTo(reason);
    assertThat(response.getBody().errors()).isEmpty();
  }

  @ParameterizedTest
  @CsvSource({
    "500, Brak użytkownika w bazie.",
    "500, ",
    "501, Not implemented details",
    "504, Gateway timeout details",
    "502, ",
    "502, '  '",
    "503, "
  })
  void hidesReasonOfServerErrors(int status, String reason) {
    var response = handler.handleResponseStatus(new ResponseStatusException(HttpStatusCode.valueOf(status), reason));

    assertThat(response.getStatusCode().value()).isEqualTo(status);
    assertThat(response.getBody()).isNotNull();
    assertThat(response.getBody().status()).isEqualTo(status);
    assertThat(response.getBody().message()).isEqualTo("Wystąpił błąd serwera.");
    assertThat(response.getBody().errors()).isEmpty();
  }

  @Test
  @ExtendWith(OutputCaptureExtension.class)
  void logsServerErrorDetails(CapturedOutput output) {
    handler.handleResponseStatus(new ResponseStatusException(HttpStatus.BAD_GATEWAY, "hidden upstream details"));

    assertThat(output).contains("Błąd serwera podczas obsługi żądania.").contains("hidden upstream details");
  }

  @Test
  @ExtendWith(OutputCaptureExtension.class)
  void doesNotLogClientErrors(CapturedOutput output) {
    handler.handleResponseStatus(new ResponseStatusException(HttpStatus.NOT_FOUND, "Missing."));

    assertThat(output).doesNotContain("Błąd serwera podczas obsługi żądania.");
  }

  @Test
  void usesDefaultMessageWhenReasonIsBlank() {
    var response = handler.handleResponseStatus(new ResponseStatusException(HttpStatus.CONFLICT, "  "));

    assertThat(response.getBody()).isNotNull();
    assertThat(response.getBody().message()).isEqualTo("Konflikt danych.");
  }

  @Test
  void mapsTypeMismatchToBadRequest() throws Exception {
    var parameter = new MethodParameter(getClass().getDeclaredMethod("target", Object.class), 0);
    var exception = new MethodArgumentTypeMismatchException("abc", Long.class, "id", parameter, null);

    var response = handler.handleTypeMismatch(exception);

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    assertThat(response.getBody()).isNotNull();
    assertThat(response.getBody().message()).isEqualTo("Nieprawidłowe dane żądania.");
    assertThat(response.getBody().errors()).isEmpty();
  }
}
