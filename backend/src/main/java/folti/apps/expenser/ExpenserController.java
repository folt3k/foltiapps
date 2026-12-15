package folti.apps.expenser;

import folti.apps.expenser.dto.UpdateExpenserItemDoneStatusDto;
import folti.apps.expenser.dto.UpsertExpenserItemDto;
import folti.apps.expenser.dto.UpsertExpenserBudgetDto;
import folti.apps.expenser.entity.ExpenserItem;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RequiredArgsConstructor
@RestController
@RequestMapping("/api/expenser")
public class ExpenserController {
  private final ExpenserService expenserService;

  @GetMapping("/budget")
  long findBudget() {
    return this.expenserService.findBudget();
  }

  @PostMapping("/budget")
  void create(@RequestBody UpsertExpenserBudgetDto dto) {
    this.expenserService.saveBudget(dto);
  }

  @GetMapping("/items")
  List<ExpenserItem> findAllItems() {
    return this.expenserService.findAllItems();
  }

  @PostMapping("/items")
  ExpenserItem create(@Valid @RequestBody UpsertExpenserItemDto dto) {
    return this.expenserService.saveItem(dto);
  }

  @PutMapping("/items/{id}")
  void update(@PathVariable Long id, @Valid @RequestBody UpsertExpenserItemDto dto) {
    this.expenserService.updateItem(id, dto);
  }

  @PatchMapping("/items/{id}/done")
  void update(@PathVariable Long id, @RequestBody UpdateExpenserItemDoneStatusDto dto) {
    this.expenserService.updateItemDoneStatus(id, dto);
  }

  @DeleteMapping("/items/{id}")
  void delete(@PathVariable Long id) {
    this.expenserService.deleteItem(id);
  }

  @DeleteMapping("/items")
  void deleteAll() {
    this.expenserService.deleteAllItems();
  }
}
