package folti.shared.user;

import folti.shared.family.dto.FamilyDto;
import folti.shared.user.dto.CurrentUserDto;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserControllerTest {
  @Mock
  private UserService userService;

  @Test
  void findCurrentUserDelegatesToService() {
    var dto = new CurrentUserDto(1L, "John", "john@example.com", new FamilyDto(2L));
    when(userService.findCurrentUser()).thenReturn(dto);

    assertThat(new UserController(userService).findCurrentUser()).isSameAs(dto);
  }

  @Test
  void findCurrentUserIsMappedToGetApiMe() throws NoSuchMethodException {
    assertThat(UserController.class.getAnnotation(RequestMapping.class).value()).containsExactly("/api");
    var method = UserController.class.getDeclaredMethod("findCurrentUser");
    assertThat(method.getAnnotation(GetMapping.class).value()).containsExactly("/me");
  }
}
