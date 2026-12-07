package folti.apps.shoppinglist;

import folti.apps.shoppinglist.dto.UpdateShoppingListItemDoneStatusDto;
import folti.apps.shoppinglist.dto.UpsertShoppingListItemDto;
import folti.apps.shoppinglist.entity.ShoppingListItem;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RequiredArgsConstructor
@RestController
@RequestMapping("/api/shopping-list")
public class ShoppingListController {
  private final ShoppingListService shoppingListService;

  @GetMapping("/items")
  List<ShoppingListItem> findAllItems() {
    return this.shoppingListService.findAllItems();
  }

  @PostMapping("/items")
  ShoppingListItem create(@Valid @RequestBody UpsertShoppingListItemDto dto) {
    return this.shoppingListService.saveItem(dto);
  }

  @PutMapping("/items/{id}")
  ShoppingListItem update(@PathVariable Long id, @Valid @RequestBody UpsertShoppingListItemDto dto) {
    return this.shoppingListService.updateItem(id, dto);
  }

  @PatchMapping("/items/{id}/done")
  void update(@PathVariable Long id, @RequestBody UpdateShoppingListItemDoneStatusDto dto) {
    this.shoppingListService.updateItemDoneStatus(id, dto);
  }

  @DeleteMapping("/items/{id}")
  void delete(@PathVariable Long id) {
    this.shoppingListService.deleteItem(id);
  }

  @DeleteMapping("/items")
  void deleteAll() {
    this.shoppingListService.deleteAllItems();
  }

  @PostMapping("/items/categorize")
  List<ShoppingListItem> categorize() {
    return this.shoppingListService.categorize();
  }
}
