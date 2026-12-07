package folti.shared.error;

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
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.server.ResponseStatusException;

import static org.assertj.core.api.Assertions.assertThat;

class ApiExceptionHandlerUnitTest {
  private final ApiExceptionHandler handler = new ApiExceptionHandler();

  @SuppressWarnings("unused")
  void target(Object dto) {}

  @Test
  void mapsValidationErrorToBadRequestWithDefaultMessage() {
    var response = handler.handleValidation();

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    assertThat(response.getBody()).isNotNull();
    assertThat(response.getBody().status()).isEqualTo(400);
    assertThat(response.getBody().message()).isEqualTo("Nieprawidłowe dane żądania.");
  }

  @Test
  void mapsResponseStatusExceptionToStatusAndReason() {
    var response = handler.handleResponseStatus(new ResponseStatusException(HttpStatus.CONFLICT, "Conflict reason."));

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
    assertThat(response.getBody()).isNotNull();
    assertThat(response.getBody().status()).isEqualTo(409);
    assertThat(response.getBody().message()).isEqualTo("Conflict reason.");
  }

  @Test
  void mapsNotReadableExceptionToBadRequest() {
    var response = handler.handleNotReadable(
      new HttpMessageNotReadableException("broken", new MockHttpInputMessage(new byte[0]))
    );

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
    assertThat(response.getBody()).isNotNull();
    assertThat(response.getBody().message()).isEqualTo("Nieprawidłowe dane żądania.");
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
    "503, Service is temporarily unavailable."
  })
  void exposesReasonOfBadGatewayAndServiceUnavailable(int status, String reason) {
    var response = handler.handleResponseStatus(new ResponseStatusException(HttpStatusCode.valueOf(status), reason));

    assertThat(response.getStatusCode().value()).isEqualTo(status);
    assertThat(response.getBody()).isNotNull();
    assertThat(response.getBody().status()).isEqualTo(status);
    assertThat(response.getBody().message()).isEqualTo(reason);
  }

  @ParameterizedTest
  @CsvSource({
    "500, User is missing in the database.",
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
  }
}
