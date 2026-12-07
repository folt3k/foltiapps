package folti.shared.error;

import folti.apps.shoppinglist.ShoppingListController;
import folti.apps.shoppinglist.ShoppingListService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.server.ResponseStatusException;

import static org.hamcrest.Matchers.empty;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ApiExceptionHandlerTest {
  private ShoppingListService service;
  private MockMvc mockMvc;

  @BeforeEach
  void setUp() {
    service = mock(ShoppingListService.class);
    mockMvc = MockMvcBuilders
      .standaloneSetup(new ShoppingListController(service))
      .setControllerAdvice(new ApiExceptionHandler())
      .build();
  }

  @Test
  void returnsValidationMessageForBlankName() throws Exception {
    mockMvc
      .perform(post("/api/shopping-list/items").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"  \"}"))
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.status").value(400))
      .andExpect(jsonPath("$.message").value("Nazwa jest wymagana."))
      .andExpect(jsonPath("$.errors[0].field").value("name"))
      .andExpect(jsonPath("$.errors[0].message").value("Nazwa jest wymagana."));
    verifyNoInteractions(service);
  }

  @Test
  void returnsBadRequestForMalformedBody() throws Exception {
    mockMvc
      .perform(post("/api/shopping-list/items").contentType(MediaType.APPLICATION_JSON).content("{"))
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.message").value("Nieprawidłowe dane żądania."))
      .andExpect(jsonPath("$.errors", empty()));
    verifyNoInteractions(service);
  }

  @Test
  void returnsReasonOfResponseStatusException() throws Exception {
    when(service.categorize()).thenThrow(new ResponseStatusException(HttpStatus.BAD_REQUEST, "Lista jest pusta."));

    mockMvc
      .perform(post("/api/shopping-list/items/categorize"))
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.status").value(400))
      .andExpect(jsonPath("$.message").value("Lista jest pusta."))
      .andExpect(jsonPath("$.errors", empty()));
  }

  @Test
  void returnsNotFoundStatus() throws Exception {
    when(service.updateItem(any(), any())).thenThrow(new ResponseStatusException(HttpStatus.NOT_FOUND));

    mockMvc
      .perform(put("/api/shopping-list/items/5").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Mleko\"}"))
      .andExpect(status().isNotFound())
      .andExpect(jsonPath("$.status").value(404))
      .andExpect(jsonPath("$.message").value("Nie znaleziono."));
  }

  @Test
  void returnsReasonOfBadGateway() throws Exception {
    when(service.categorize()).thenThrow(
      new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Nie udało się skategoryzować listy.")
    );

    mockMvc
      .perform(post("/api/shopping-list/items/categorize"))
      .andExpect(status().isBadGateway())
      .andExpect(jsonPath("$.status").value(502))
      .andExpect(jsonPath("$.message").value("Nie udało się skategoryzować listy."))
      .andExpect(jsonPath("$.errors", empty()));
  }

  @Test
  void hidesReasonOfInternalServerError() throws Exception {
    when(service.categorize()).thenThrow(
      new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Brak użytkownika w bazie.")
    );

    mockMvc
      .perform(post("/api/shopping-list/items/categorize"))
      .andExpect(status().isInternalServerError())
      .andExpect(jsonPath("$.status").value(500))
      .andExpect(jsonPath("$.message").value("Wystąpił błąd serwera."))
      .andExpect(jsonPath("$.errors", empty()));
  }

  @Test
  void returnsBadRequestForInvalidPathVariable() throws Exception {
    mockMvc
      .perform(put("/api/shopping-list/items/abc").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Mleko\"}"))
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.status").value(400))
      .andExpect(jsonPath("$.message").value("Nieprawidłowe dane żądania."));
    verifyNoInteractions(service);
  }
}
