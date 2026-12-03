package folti.shared.user;

import folti.shared.user.dto.CurrentUserDto;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RequiredArgsConstructor
@RestController
@RequestMapping("/api")
public class UserController {
  private final UserService userService;

  @GetMapping("/me")
  CurrentUserDto findCurrentUser() {
    return this.userService.findCurrentUser();
  }
}
