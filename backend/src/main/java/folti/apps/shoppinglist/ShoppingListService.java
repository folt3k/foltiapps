package folti.apps.shoppinglist;

import folti.apps.shoppinglist.dto.UpdateShoppingListItemDoneStatusDto;
import folti.apps.shoppinglist.dto.UpsertShoppingListItemDto;
import folti.apps.shoppinglist.entity.ShoppingCategory;
import folti.apps.shoppinglist.entity.ShoppingListItem;
import folti.apps.shoppinglist.repository.ShoppingListItemRepository;
import folti.shared.user.CurrentUserProvider;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

@RequiredArgsConstructor
@Service
public class ShoppingListService {
  private static final Pattern UNIT_SUFFIX = Pattern.compile("^(.*?)\\s+(\\d+)\\s*(kg|dag|g|ml|l)$", Pattern.CASE_INSENSITIVE);
  private static final Pattern NUMBER_SUFFIX = Pattern.compile("^(.*?)\\s+(\\d+)$");

  private final ShoppingListItemRepository shoppingListItemRepository;
  private final ShoppingListMapper shoppingListMapper;
  private final ShoppingListCategorizer shoppingListCategorizer;
  private final CurrentUserProvider currentUserProvider;

  public List<ShoppingListItem> findAllItems() {
    return shoppingListItemRepository.findAllByFamilyIdOrderByCreatedAtAsc(currentUserProvider.currentFamilyId());
  }

  public ShoppingListItem saveItem(UpsertShoppingListItemDto dto) {
    var item = shoppingListMapper.createItemFromDto(normalize(dto));
    item.setFamilyId(currentUserProvider.currentFamilyId());
    return shoppingListItemRepository.save(item);
  }

  @Transactional
  public ShoppingListItem updateItem(Long id, UpsertShoppingListItemDto dto) {
    var item = findItem(id);
    shoppingListMapper.updateItemFromDto(normalize(dto), item);
    return shoppingListItemRepository.save(item);
  }

  @Transactional
  public void updateItemDoneStatus(Long id, UpdateShoppingListItemDoneStatusDto dto) {
    var item = findItem(id);
    shoppingListMapper.updateItemDoneStatus(dto, item);
    shoppingListItemRepository.save(item);
  }

  @Transactional
  public void deleteItem(Long id) {
    shoppingListItemRepository.deleteByIdAndFamilyId(id, currentUserProvider.currentFamilyId());
  }

  @Transactional
  public void deleteAllItems() {
    shoppingListItemRepository.deleteAllByFamilyId(currentUserProvider.currentFamilyId());
  }

  @Transactional
  public List<ShoppingListItem> categorize() {
    var familyId = currentUserProvider.currentFamilyId();
    var openItems = shoppingListItemRepository.findAllByFamilyIdAndDoneFalseOrderByCreatedAtAsc(familyId);
    if (openItems.isEmpty()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Lista jest pusta.");
    }

    var assignments = shoppingListCategorizer.categorize(openItems);
    openItems.forEach((item) -> item.setCategory(assignments.getOrDefault(item.getId(), ShoppingCategory.OTHER)));
    shoppingListItemRepository.saveAll(openItems);

    return shoppingListItemRepository.findAllByFamilyIdOrderByCreatedAtAsc(familyId);
  }

  private ShoppingListItem findItem(Long id) {
    return shoppingListItemRepository
      .findByIdAndFamilyId(id, currentUserProvider.currentFamilyId())
      .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
  }

  private UpsertShoppingListItemDto normalize(UpsertShoppingListItemDto dto) {
    var name = dto.name() == null ? "" : dto.name().trim();
    if (name.isEmpty()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Nazwa jest wymagana.");
    }
    return new UpsertShoppingListItemDto(normalizeTrailingNumber(name));
  }

  private String normalizeTrailingNumber(String name) {
    var unitMatch = UNIT_SUFFIX.matcher(name);
    if (unitMatch.matches()) {
      return "%s (%s%s)".formatted(unitMatch.group(1).stripTrailing(), unitMatch.group(2), unitMatch.group(3).toLowerCase(Locale.ROOT));
    }

    var numberMatch = NUMBER_SUFFIX.matcher(name);
    if (!numberMatch.matches()) {
      return name;
    }

    var number = numberMatch.group(2);
    var suffix = number.length() <= 2 ? "(%s szt.)".formatted(number) : "(%sg)".formatted(number);
    return "%s %s".formatted(numberMatch.group(1).stripTrailing(), suffix);
  }
}
