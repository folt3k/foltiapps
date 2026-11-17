package folti.apps.homebudget;

import folti.apps.homebudget.dto.UpsertHomeBudgetItemDto;
import folti.apps.homebudget.entity.HomeBudgetItem;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RequiredArgsConstructor
@RestController
@RequestMapping("/api/home-budget")
public class HomeBudgetController {
  private final HomeBudgetService homeBudgetService;

  @GetMapping("/items")
  List<HomeBudgetItem> findItems(@RequestParam int year, @RequestParam int month) {
    return this.homeBudgetService.findItems(year, month);
  }

  @PostMapping("/items")
  HomeBudgetItem createItem(@RequestBody UpsertHomeBudgetItemDto dto) {
    return this.homeBudgetService.createItem(dto);
  }

  @PutMapping("/items/{id}")
  HomeBudgetItem updateItem(@PathVariable Long id, @RequestBody UpsertHomeBudgetItemDto dto) {
    return this.homeBudgetService.updateItem(id, dto);
  }

  @DeleteMapping("/items/{id}")
  void deleteItem(@PathVariable Long id) {
    this.homeBudgetService.deleteItem(id);
  }
}
