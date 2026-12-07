package folti.apps.shoppinglist;

import folti.apps.shoppinglist.dto.UpsertShoppingListItemDto;
import folti.apps.shoppinglist.entity.ShoppingListItem;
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
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringJUnitWebConfig(classes = {WebConfig.class, ApiExceptionHandler.class, ShoppingListController.class})
class ShoppingListControllerTest {
  @MockitoBean
  private ShoppingListService service;

  @Autowired
  private WebApplicationContext context;

  private MockMvc mockMvc;

  @BeforeEach
  void setUp() {
    mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
  }

  @Test
  void createItemRejectsTooLongName() throws Exception {
    mockMvc
      .perform(
        post("/api/shopping-list/items")
          .contentType(MediaType.APPLICATION_JSON)
          .content("{\"name\":\"" + "a".repeat(256) + "\"}")
      )
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.message").value("Nazwa jest za długa."))
      .andExpect(jsonPath("$.errors[0].field").value("name"));
    verifyNoInteractions(service);
  }

  @Test
  void createItemPassesStrippedName() throws Exception {
    when(service.saveItem(any())).thenReturn(new ShoppingListItem());

    mockMvc
      .perform(post("/api/shopping-list/items").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"  Mleko 2 \"}"))
      .andExpect(status().isOk());
    verify(service).saveItem(new UpsertShoppingListItemDto("Mleko 2"));
  }

  @Test
  void updateItemRejectsBlankName() throws Exception {
    mockMvc
      .perform(put("/api/shopping-list/items/4").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"\\t \"}"))
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.message").value("Nazwa jest wymagana."));
    verifyNoInteractions(service);
  }

  @Test
  void updateItemRejectsMissingName() throws Exception {
    mockMvc
      .perform(put("/api/shopping-list/items/4").contentType(MediaType.APPLICATION_JSON).content("{}"))
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.message").value("Nazwa jest wymagana."));
    verifyNoInteractions(service);
  }

  @Test
  void updateItemRejectsMissingBody() throws Exception {
    mockMvc
      .perform(put("/api/shopping-list/items/4").contentType(MediaType.APPLICATION_JSON))
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.message").value("Nieprawidłowe dane żądania."))
      .andExpect(jsonPath("$.errors", empty()));
    verifyNoInteractions(service);
  }

  @Test
  void updateItemPassesStrippedName() throws Exception {
    when(service.updateItem(eq(4L), any())).thenReturn(new ShoppingListItem());

    mockMvc
      .perform(put("/api/shopping-list/items/4").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\" Chleb \"}"))
      .andExpect(status().isOk());
    verify(service).updateItem(4L, new UpsertShoppingListItemDto("Chleb"));
  }
}
