package folti.apps.expenser;

import folti.apps.expenser.dto.UpsertExpenserItemDto;
import folti.apps.expenser.entity.ExpenserItem;
import folti.config.WebConfig;
import folti.shared.error.ApiExceptionHandler;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.junit.jupiter.web.SpringJUnitWebConfig;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import static org.hamcrest.Matchers.empty;
import static org.hamcrest.Matchers.hasSize;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringJUnitWebConfig(classes = {WebConfig.class, ApiExceptionHandler.class, ExpenserController.class})
class ExpenserControllerTest {
  @MockitoBean
  private ExpenserService service;

  @Autowired
  private WebApplicationContext context;

  private MockMvc mockMvc;

  @BeforeEach
  void setUp() {
    mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
  }

  @Test
  void createItemRejectsBlankName() throws Exception {
    mockMvc
      .perform(post("/api/expenser/items").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"   \",\"value\":5}"))
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.status").value(400))
      .andExpect(jsonPath("$.message").value("Nazwa jest wymagana."))
      .andExpect(jsonPath("$.errors", hasSize(1)))
      .andExpect(jsonPath("$.errors[0].field").value("name"));
    verifyNoInteractions(service);
  }

  @Test
  void createItemRejectsMissingName() throws Exception {
    mockMvc
      .perform(post("/api/expenser/items").contentType(MediaType.APPLICATION_JSON).content("{\"value\":5}"))
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.message").value("Nazwa jest wymagana."));
    verifyNoInteractions(service);
  }

  @Test
  void createItemPassesStrippedName() throws Exception {
    when(service.saveItem(any())).thenReturn(new ExpenserItem());

    mockMvc
      .perform(post("/api/expenser/items").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"  Kawa  \",\"value\":5}"))
      .andExpect(status().isOk());
    verify(service).saveItem(new UpsertExpenserItemDto("Kawa", 5));
  }

  @Test
  void updateItemRejectsTooLongName() throws Exception {
    mockMvc
      .perform(
        put("/api/expenser/items/3")
          .contentType(MediaType.APPLICATION_JSON)
          .content("{\"name\":\"" + "a".repeat(256) + "\",\"value\":5}")
      )
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.message").value("Nazwa jest za długa."));
    verifyNoInteractions(service);
  }

  @Test
  void updateItemAcceptsNameOfMaxLengthAfterStrip() throws Exception {
    var name = "a".repeat(255);

    mockMvc
      .perform(
        put("/api/expenser/items/3")
          .contentType(MediaType.APPLICATION_JSON)
          .content("{\"name\":\"  " + name + "  \",\"value\":5}")
      )
      .andExpect(status().isOk());
    verify(service).updateItem(3L, new UpsertExpenserItemDto(name, 5));
  }

  @Test
  void updateItemRejectsUnreadableValue() throws Exception {
    mockMvc
      .perform(
        put("/api/expenser/items/3").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"Kawa\",\"value\":\"abc\"}")
      )
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.message").value("Nieprawidłowe dane żądania."))
      .andExpect(jsonPath("$.errors", empty()));
    verifyNoInteractions(service);
  }
}
