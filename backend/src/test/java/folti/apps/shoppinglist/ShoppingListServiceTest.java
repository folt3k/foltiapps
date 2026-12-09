package folti.apps.shoppinglist;

import folti.apps.shoppinglist.dto.UpdateShoppingListItemDoneStatusDto;
import folti.apps.shoppinglist.dto.UpsertShoppingListItemDto;
import folti.apps.shoppinglist.entity.ShoppingCategory;
import folti.apps.shoppinglist.entity.ShoppingListItem;
import folti.apps.shoppinglist.repository.ShoppingListItemRepository;
import folti.shared.user.CurrentUserProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ShoppingListServiceTest {
  private static final Long FAMILY_ID = 10L;

  @Mock
  private ShoppingListItemRepository repository;

  @Mock
  private ShoppingListCategorizer categorizer;

  @Mock
  private CurrentUserProvider currentUserProvider;

  private ShoppingListService service;

  @BeforeEach
  void setUp() {
    service = new ShoppingListService(repository, new ShoppingListMapperImpl(), categorizer, currentUserProvider);
    lenient().when(currentUserProvider.currentFamilyId()).thenReturn(FAMILY_ID);
  }

  private static ShoppingListItem item(Long id, String name) {
    var item = new ShoppingListItem();
    item.setId(id);
    item.setName(name);
    item.setFamilyId(FAMILY_ID);
    return item;
  }

  @Test
  void findAllItemsReturnsOnlyFamilyItems() {
    var items = List.of(item(1L, "Milk"));
    when(repository.findAllByFamilyIdOrderByCreatedAtAsc(FAMILY_ID)).thenReturn(items);

    assertThat(service.findAllItems()).isSameAs(items);
  }

  @ParameterizedTest
  @CsvSource({
    "'  Milk  ', Milk",
    "Apples 3, Apples (3 szt.)",
    "Ser 200, Ser (200g)",
    "Flour 1KG, Flour (1kg)"
  })
  void saveItemNormalizesNameAndAssignsFamily(String input, String expected) {
    when(repository.save(any(ShoppingListItem.class))).thenAnswer(inv -> inv.getArgument(0));

    var result = service.saveItem(new UpsertShoppingListItemDto(input));

    assertThat(result.getName()).isEqualTo(expected);
    assertThat(result.getFamilyId()).isEqualTo(FAMILY_ID);
    assertThat(result.getId()).isNull();
  }

  @Test
  void updateItemChangesFamilyItem() {
    var existing = item(2L, "Stare");
    when(repository.findByIdAndFamilyId(2L, FAMILY_ID)).thenReturn(Optional.of(existing));
    when(repository.save(existing)).thenReturn(existing);

    var result = service.updateItem(2L, new UpsertShoppingListItemDto(" Bread "));

    assertThat(result).isSameAs(existing);
    assertThat(existing.getName()).isEqualTo("Bread");
    assertThat(existing.getFamilyId()).isEqualTo(FAMILY_ID);
  }

  @Test
  void updateItemReturnsNotFoundForForeignItem() {
    when(repository.findByIdAndFamilyId(2L, FAMILY_ID)).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service.updateItem(2L, new UpsertShoppingListItemDto("Bread")))
      .isInstanceOfSatisfying(ResponseStatusException.class, e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
    verify(repository, never()).save(any());
  }

  @Test
  void updateItemDoneStatusChangesFamilyItem() {
    var existing = item(2L, "Bread");
    when(repository.findByIdAndFamilyId(2L, FAMILY_ID)).thenReturn(Optional.of(existing));

    service.updateItemDoneStatus(2L, new UpdateShoppingListItemDoneStatusDto(true));

    verify(repository).save(existing);
    assertThat(existing.isDone()).isTrue();
  }

  @Test
  void updateItemDoneStatusReturnsNotFoundForForeignItem() {
    when(repository.findByIdAndFamilyId(2L, FAMILY_ID)).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service.updateItemDoneStatus(2L, new UpdateShoppingListItemDoneStatusDto(true)))
      .isInstanceOfSatisfying(ResponseStatusException.class, e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
    verify(repository, never()).save(any());
  }

  @Test
  void deleteItemDeletesOnlyWithinFamily() {
    when(repository.deleteByIdAndFamilyId(2L, FAMILY_ID)).thenReturn(1L);

    service.deleteItem(2L);

    verify(repository).deleteByIdAndFamilyId(2L, FAMILY_ID);
    verify(repository, never()).deleteById(any());
  }

  @Test
  void deleteItemReturnsNotFoundWhenNothingDeleted() {
    when(repository.deleteByIdAndFamilyId(2L, FAMILY_ID)).thenReturn(0L);

    assertThatThrownBy(() -> service.deleteItem(2L))
      .isInstanceOfSatisfying(ResponseStatusException.class, e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
  }

  @Test
  void deleteAllItemsDeletesOnlyFamilyItems() {
    service.deleteAllItems();

    verify(repository).deleteAllByFamilyId(FAMILY_ID);
    verify(repository, never()).deleteAll();
  }

  @Test
  void categorizeUsesOnlyOpenFamilyItems() {
    var milk = item(1L, "Milk");
    var nails = item(2L, "Nails");
    var open = List.of(milk, nails);
    var all = List.of(milk, nails, item(3L, "Kupione"));
    when(repository.findAllByFamilyIdAndDoneFalseOrderByCreatedAtAsc(FAMILY_ID)).thenReturn(open);
    when(categorizer.categorize(open)).thenReturn(Map.of(1L, ShoppingCategory.values()[0]));
    when(repository.findAllByFamilyIdOrderByCreatedAtAsc(FAMILY_ID)).thenReturn(all);

    var result = service.categorize();

    assertThat(result).isSameAs(all);
    assertThat(milk.getCategory()).isEqualTo(ShoppingCategory.values()[0]);
    assertThat(nails.getCategory()).isEqualTo(ShoppingCategory.OTHER);
    verify(repository).saveAll(open);
    verify(currentUserProvider, times(1)).currentFamilyId();
  }

  @Test
  void categorizeRejectsEmptyFamilyList() {
    when(repository.findAllByFamilyIdAndDoneFalseOrderByCreatedAtAsc(FAMILY_ID)).thenReturn(List.of());

    assertThatThrownBy(() -> service.categorize())
      .isInstanceOfSatisfying(ResponseStatusException.class, e -> {
        assertThat(e.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(e.getReason()).isEqualTo("Lista jest pusta.");
      });
    verifyNoInteractions(categorizer);
  }
}
