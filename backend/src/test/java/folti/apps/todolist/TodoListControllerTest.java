package folti.apps.todolist;

import folti.apps.todolist.dto.MoveTodoSectionDto;
import folti.apps.todolist.dto.MoveTodoTaskDto;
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

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringJUnitWebConfig(classes = {WebConfig.class, ApiExceptionHandler.class, TodoListController.class})
class TodoListControllerTest {
  @MockitoBean
  private TodoListService service;

  @Autowired
  private WebApplicationContext context;

  private MockMvc mockMvc;

  @BeforeEach
  void setUp() {
    mockMvc = MockMvcBuilders.webAppContextSetup(context).build();
  }

  @Test
  void createSectionRejectsBlankName() throws Exception {
    mockMvc
      .perform(post("/api/todo-list/sections").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\" \"}"))
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.message").value("Nieprawidłowe dane żądania."));
    verifyNoInteractions(service);
  }

  @Test
  void updateTaskRejectsTooLongName() throws Exception {
    mockMvc
      .perform(
        put("/api/todo-list/tasks/3")
          .contentType(MediaType.APPLICATION_JSON)
          .content("{\"name\":\"" + "a".repeat(256) + "\"}")
      )
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.message").value("Nieprawidłowe dane żądania."));
    verifyNoInteractions(service);
  }

  @Test
  void createTaskRejectsMissingName() throws Exception {
    mockMvc
      .perform(post("/api/todo-list/sections/1/tasks").contentType(MediaType.APPLICATION_JSON).content("{}"))
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.message").value("Nieprawidłowe dane żądania."));
    verifyNoInteractions(service);
  }

  @Test
  void moveTaskRequiresSection() throws Exception {
    mockMvc
      .perform(patch("/api/todo-list/tasks/3/move").contentType(MediaType.APPLICATION_JSON).content("{\"index\":0}"))
      .andExpect(status().isBadRequest())
      .andExpect(jsonPath("$.message").value("Nieprawidłowe dane żądania."));
    verifyNoInteractions(service);
  }

  @Test
  void moveTaskDelegatesValidRequest() throws Exception {
    mockMvc
      .perform(
        patch("/api/todo-list/tasks/3/move").contentType(MediaType.APPLICATION_JSON).content("{\"sectionId\":2,\"index\":1}")
      )
      .andExpect(status().isOk());
    verify(service).moveTask(3L, new MoveTodoTaskDto(2L, 1));
  }

  @Test
  void moveSectionDelegatesValidRequest() throws Exception {
    mockMvc
      .perform(patch("/api/todo-list/sections/2/move").contentType(MediaType.APPLICATION_JSON).content("{\"index\":1}"))
      .andExpect(status().isOk());
    verify(service).moveSection(2L, new MoveTodoSectionDto(1));
  }
}
