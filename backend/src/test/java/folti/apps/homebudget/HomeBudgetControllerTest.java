package folti.apps.homebudget;

import folti.apps.homebudget.dto.UpsertHomeBudgetPeriodDto;
import folti.apps.homebudget.dto.UpsertHomeBudgetItemDto;
import folti.apps.homebudget.entity.HomeBudgetCategory;
import folti.apps.homebudget.entity.HomeBudgetItem;
import folti.apps.homebudget.entity.HomeBudgetPeriod;
import folti.config.WebConfig;
import folti.shared.error.ApiExceptionHandler;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.junit.jupiter.web.SpringJUnitWebConfig;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.doThrow;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringJUnitWebConfig(classes = {WebConfig.class, ApiExceptionHandler.class, HomeBudgetController.class})
class HomeBudgetControllerTest {
  @MockitoBean
  private HomeBudgetService service;

  @Autowired
  private WebApplicationContext context;

  private MockMvc mockMvc;

  @BeforeEach
  void setUp() {
    mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
  }

  @Test
  void createPeriodRejectsStartAfterEnd() throws Exception {
    mockMvc
      .perform(
        post("/api/home-budget/periods")
          .contentType(MediaType.APPLICATION_JSON)
          .content("{\"startDate\":\"2026-11-15\",\"endDate\":\"2026-11-14\"}")
      )
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.status").value(400))
      .andExpect(jsonPath("$.message").value("Nieprawidłowe dane żądania."));
    verifyNoInteractions(service);
  }

  @Test
  void createPeriodRejectsMissingDates() throws Exception {
    mockMvc
      .perform(post("/api/home-budget/periods").contentType(MediaType.APPLICATION_JSON).content("{}"))
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.message").value("Nieprawidłowe dane żądania."));
    verifyNoInteractions(service);
  }

  @Test
  void createPeriodDelegatesValidRequest() throws Exception {
    var dto = new UpsertHomeBudgetPeriodDto(LocalDate.of(2026, 11, 15), LocalDate.of(2026, 12, 14));
    when(service.createPeriod(dto)).thenReturn(new HomeBudgetPeriod());

    mockMvc
      .perform(
        post("/api/home-budget/periods")
          .contentType(MediaType.APPLICATION_JSON)
          .content("{\"startDate\":\"2026-11-15\",\"endDate\":\"2026-12-14\"}")
      )
      .andExpect(status().isOk());
    verify(service).createPeriod(dto);
  }

  @Test
  void createPeriodReturnsConflictReason() throws Exception {
    when(service.createPeriod(any())).thenThrow(
      new ResponseStatusException(HttpStatus.CONFLICT, "Okres nakłada się na istniejący okres.")
    );

    mockMvc
      .perform(
        post("/api/home-budget/periods")
          .contentType(MediaType.APPLICATION_JSON)
          .content("{\"startDate\":\"2026-11-15\",\"endDate\":\"2026-12-14\"}")
      )
      .andExpect(status().isConflict())
      .andExpect(jsonPath("$.status").value(409))
      .andExpect(jsonPath("$.message").value("Okres nakłada się na istniejący okres."));
  }

  @Test
  void updatePeriodDelegatesValidRequest() throws Exception {
    var dto = new UpsertHomeBudgetPeriodDto(LocalDate.of(2026, 11, 16), LocalDate.of(2026, 12, 20));
    var period = new HomeBudgetPeriod();
    period.setId(7L);
    period.setStartDate(dto.getStartDate());
    period.setEndDate(dto.getEndDate());
    when(service.updatePeriod(7L, dto)).thenReturn(period);

    mockMvc
      .perform(
        put("/api/home-budget/periods/7")
          .contentType(MediaType.APPLICATION_JSON)
          .content("{\"startDate\":\"2026-11-16\",\"endDate\":\"2026-12-20\"}")
      )
      .andExpect(status().isOk())
      .andExpect(jsonPath("$.id").value(7))
      .andExpect(jsonPath("$.startDate").value("2026-11-16"))
      .andExpect(jsonPath("$.endDate").value("2026-12-20"));
    verify(service).updatePeriod(7L, dto);
  }

  @Test
  void updatePeriodRejectsStartAfterEnd() throws Exception {
    mockMvc
      .perform(
        put("/api/home-budget/periods/7")
          .contentType(MediaType.APPLICATION_JSON)
          .content("{\"startDate\":\"2026-11-15\",\"endDate\":\"2026-11-14\"}")
      )
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.status").value(400))
      .andExpect(jsonPath("$.message").value("Nieprawidłowe dane żądania."));
    verifyNoInteractions(service);
  }

  @Test
  void updatePeriodRejectsMissingDates() throws Exception {
    mockMvc
      .perform(put("/api/home-budget/periods/7").contentType(MediaType.APPLICATION_JSON).content("{}"))
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.message").value("Nieprawidłowe dane żądania."));
    verifyNoInteractions(service);
  }

  @Test
  void updatePeriodReturnsConflictReason() throws Exception {
    when(service.updatePeriod(eq(7L), any())).thenThrow(
      new ResponseStatusException(HttpStatus.CONFLICT, "Można edytować i usuwać tylko najnowszy okres.")
    );

    mockMvc
      .perform(
        put("/api/home-budget/periods/7")
          .contentType(MediaType.APPLICATION_JSON)
          .content("{\"startDate\":\"2026-11-15\",\"endDate\":\"2026-12-14\"}")
      )
      .andExpect(status().isConflict())
      .andExpect(jsonPath("$.status").value(409))
      .andExpect(jsonPath("$.message").value("Można edytować i usuwać tylko najnowszy okres."));
  }

  @Test
  void updatePeriodReturnsNotFound() throws Exception {
    when(service.updatePeriod(eq(99L), any())).thenThrow(new ResponseStatusException(HttpStatus.NOT_FOUND));

    mockMvc
      .perform(
        put("/api/home-budget/periods/99")
          .contentType(MediaType.APPLICATION_JSON)
          .content("{\"startDate\":\"2026-11-15\",\"endDate\":\"2026-12-14\"}")
      )
      .andExpect(status().isNotFound())
      .andExpect(jsonPath("$.status").value(404));
  }

  @Test
  void deletePeriodDelegatesToService() throws Exception {
    mockMvc.perform(delete("/api/home-budget/periods/7")).andExpect(status().isOk());
    verify(service).deletePeriod(7L);
  }

  @Test
  void deletePeriodReturnsConflictReason() throws Exception {
    doThrow(new ResponseStatusException(HttpStatus.CONFLICT, "Można edytować i usuwać tylko najnowszy okres."))
      .when(service)
      .deletePeriod(7L);

    mockMvc
      .perform(delete("/api/home-budget/periods/7"))
      .andExpect(status().isConflict())
      .andExpect(jsonPath("$.status").value(409))
      .andExpect(jsonPath("$.message").value("Można edytować i usuwać tylko najnowszy okres."));
  }

  @Test
  void deletePeriodReturnsNotFound() throws Exception {
    doThrow(new ResponseStatusException(HttpStatus.NOT_FOUND)).when(service).deletePeriod(99L);

    mockMvc
      .perform(delete("/api/home-budget/periods/99"))
      .andExpect(status().isNotFound())
      .andExpect(jsonPath("$.status").value(404));
  }

  @Test
  void createItemRejectsZeroAmount() throws Exception {
    mockMvc
      .perform(
        post("/api/home-budget/periods/7/items")
          .contentType(MediaType.APPLICATION_JSON)
          .content("{\"name\":\"Coffee\",\"amount\":0,\"category\":\"FIXED_COSTS\"}")
      )
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.message").value("Nieprawidłowe dane żądania."));
    verifyNoInteractions(service);
  }

  @Test
  void createItemPassesTrimmedName() throws Exception {
    when(service.createItem(eq(7L), any())).thenReturn(new HomeBudgetItem());

    mockMvc
      .perform(
        post("/api/home-budget/periods/7/items")
          .contentType(MediaType.APPLICATION_JSON)
          .content("{\"name\":\"  Coffee  \",\"amount\":12.5,\"category\":\"FIXED_COSTS\"}")
      )
      .andExpect(status().isOk());
    verify(service).createItem(7L, new UpsertHomeBudgetItemDto("Coffee", new BigDecimal("12.5"), HomeBudgetCategory.FIXED_COSTS));
  }

  @Test
  void updateItemRejectsSeveralFieldsWithDeterministicMessage() throws Exception {
    mockMvc
      .perform(
        put("/api/home-budget/items/5")
          .contentType(MediaType.APPLICATION_JSON)
          .content("{\"name\":\" \",\"amount\":10000000000}")
      )
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.message").value("Nieprawidłowe dane żądania."));
    verifyNoInteractions(service);
  }

  @Test
  void updateItemReturnsNotFound() throws Exception {
    when(service.updateItem(eq(5L), any())).thenThrow(new ResponseStatusException(HttpStatus.NOT_FOUND));

    mockMvc
      .perform(
        put("/api/home-budget/items/5")
          .contentType(MediaType.APPLICATION_JSON)
          .content("{\"name\":\"Coffee\",\"amount\":1,\"category\":\"FIXED_COSTS\"}")
      )
      .andExpect(status().isNotFound())
      .andExpect(jsonPath("$.status").value(404));
  }
}
