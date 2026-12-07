package folti.apps.homebudget;

import folti.apps.homebudget.dto.CreateHomeBudgetPeriodDto;
import folti.apps.homebudget.dto.UpsertHomeBudgetItemDto;
import folti.apps.homebudget.entity.HomeBudgetItem;
import folti.apps.homebudget.entity.HomeBudgetPeriod;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RequiredArgsConstructor
@RestController
@RequestMapping("/api/home-budget")
public class HomeBudgetController {
  private final HomeBudgetService homeBudgetService;

  @GetMapping("/periods")
  List<HomeBudgetPeriod> findPeriods() {
    return this.homeBudgetService.findPeriods();
  }

  @PostMapping("/periods")
  HomeBudgetPeriod createPeriod(@Valid @RequestBody CreateHomeBudgetPeriodDto dto) {
    return this.homeBudgetService.createPeriod(dto);
  }

  @GetMapping("/periods/{id}/items")
  List<HomeBudgetItem> findItems(@PathVariable Long id) {
    return this.homeBudgetService.findItems(id);
  }

  @PostMapping("/periods/{id}/items")
  HomeBudgetItem createItem(@PathVariable Long id, @Valid @RequestBody UpsertHomeBudgetItemDto dto) {
    return this.homeBudgetService.createItem(id, dto);
  }

  @PutMapping("/items/{id}")
  HomeBudgetItem updateItem(@PathVariable Long id, @Valid @RequestBody UpsertHomeBudgetItemDto dto) {
    return this.homeBudgetService.updateItem(id, dto);
  }

  @DeleteMapping("/items/{id}")
  void deleteItem(@PathVariable Long id) {
    this.homeBudgetService.deleteItem(id);
  }
}
