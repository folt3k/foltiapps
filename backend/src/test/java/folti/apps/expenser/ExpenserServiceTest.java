package folti.apps.expenser;

import folti.apps.expenser.dto.UpdateExpenserItemDoneStatusDto;
import folti.apps.expenser.dto.UpsertExpenserBudgetDto;
import folti.apps.expenser.dto.UpsertExpenserItemDto;
import folti.apps.expenser.entity.ExpenserBudget;
import folti.apps.expenser.entity.ExpenserItem;
import folti.apps.expenser.repository.ExpenserBudgetRepository;
import folti.apps.expenser.repository.ExpenserItemRepository;
import folti.shared.user.CurrentUserProvider;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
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
class ExpenserServiceTest {
  private static final Long FAMILY_ID = 10L;

  @Mock
  private ExpenserItemRepository itemRepository;

  @Mock
  private ExpenserBudgetRepository budgetRepository;

  @Mock
  private CurrentUserProvider currentUserProvider;

  private ExpenserService service;

  @BeforeEach
  void setUp() {
    service = new ExpenserService(itemRepository, budgetRepository, new ExpenserMapperImpl(), currentUserProvider);
    lenient().when(currentUserProvider.currentFamilyId()).thenReturn(FAMILY_ID);
  }

  private static ExpenserItem item(Long id, String name, long value, boolean done) {
    var item = new ExpenserItem();
    item.setId(id);
    item.setName(name);
    item.setValue(value);
    item.setDone(done);
    item.setFamilyId(FAMILY_ID);
    return item;
  }

  private static ExpenserBudget budget(Long id, long value) {
    var budget = new ExpenserBudget();
    budget.setId(id);
    budget.setValue(value);
    budget.setFamilyId(FAMILY_ID);
    return budget;
  }

  @Test
  void findBudgetReturnsValueOfFamilyBudget() {
    when(budgetRepository.findFirstByFamilyIdOrderByCreatedAtAsc(FAMILY_ID)).thenReturn(Optional.of(budget(1L, 5000)));

    assertThat(service.findBudget()).isEqualTo(5000);
    verify(currentUserProvider, times(1)).currentFamilyId();
  }

  @Test
  void findBudgetReturnsZeroWhenFamilyHasNoBudget() {
    when(budgetRepository.findFirstByFamilyIdOrderByCreatedAtAsc(FAMILY_ID)).thenReturn(Optional.empty());

    assertThat(service.findBudget()).isZero();
  }

  @Test
  void saveBudgetUpdatesExistingFamilyBudget() {
    var existing = budget(1L, 100);
    when(budgetRepository.findFirstByFamilyIdOrderByCreatedAtAsc(FAMILY_ID)).thenReturn(Optional.of(existing));

    service.saveBudget(new UpsertExpenserBudgetDto(700));

    verify(budgetRepository).save(existing);
    assertThat(existing.getValue()).isEqualTo(700);
    assertThat(existing.getId()).isEqualTo(1L);
    assertThat(existing.getFamilyId()).isEqualTo(FAMILY_ID);
    verify(currentUserProvider, times(1)).currentFamilyId();
  }

  @Test
  void saveBudgetCreatesBudgetForFamilyWhenMissing() {
    when(budgetRepository.findFirstByFamilyIdOrderByCreatedAtAsc(FAMILY_ID)).thenReturn(Optional.empty());

    service.saveBudget(new UpsertExpenserBudgetDto(300));

    var captor = ArgumentCaptor.forClass(ExpenserBudget.class);
    verify(budgetRepository).save(captor.capture());
    assertThat(captor.getValue().getId()).isNull();
    assertThat(captor.getValue().getValue()).isEqualTo(300);
    assertThat(captor.getValue().getFamilyId()).isEqualTo(FAMILY_ID);
    verify(currentUserProvider, times(1)).currentFamilyId();
  }

  @Test
  void findAllItemsReturnsOnlyFamilyItems() {
    var items = List.of(item(1L, "Electricity", 200, false));
    when(itemRepository.findAllByFamilyIdOrderByCreatedAtAsc(FAMILY_ID)).thenReturn(items);

    assertThat(service.findAllItems()).isSameAs(items);
  }

  @Test
  void saveItemAssignsCurrentFamily() {
    when(itemRepository.save(any(ExpenserItem.class))).thenAnswer(inv -> inv.getArgument(0));

    var result = service.saveItem(new UpsertExpenserItemDto("Gaz", 150));

    assertThat(result.getId()).isNull();
    assertThat(result.getName()).isEqualTo("Gaz");
    assertThat(result.getValue()).isEqualTo(150);
    assertThat(result.getFamilyId()).isEqualTo(FAMILY_ID);
  }

  @Test
  void updateItemChangesFamilyItem() {
    var existing = item(4L, "Stare", 1, true);
    when(itemRepository.findByIdAndFamilyId(4L, FAMILY_ID)).thenReturn(Optional.of(existing));

    service.updateItem(4L, new UpsertExpenserItemDto("Nowe", 99));

    verify(itemRepository).save(existing);
    assertThat(existing.getName()).isEqualTo("Nowe");
    assertThat(existing.getValue()).isEqualTo(99);
    assertThat(existing.getFamilyId()).isEqualTo(FAMILY_ID);
  }

  @Test
  void updateItemReturnsNotFoundForForeignOrMissingItem() {
    when(itemRepository.findByIdAndFamilyId(4L, FAMILY_ID)).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service.updateItem(4L, new UpsertExpenserItemDto("Nowe", 99)))
      .isInstanceOfSatisfying(ResponseStatusException.class, e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
    verify(itemRepository, never()).save(any());
  }

  @Test
  void updateItemDoneStatusChangesFamilyItem() {
    var existing = item(4L, "Electricity", 1, false);
    when(itemRepository.findByIdAndFamilyId(4L, FAMILY_ID)).thenReturn(Optional.of(existing));

    service.updateItemDoneStatus(4L, new UpdateExpenserItemDoneStatusDto(true));

    verify(itemRepository).save(existing);
    assertThat(existing.isDone()).isTrue();
  }

  @Test
  void updateItemDoneStatusReturnsNotFoundForForeignItem() {
    when(itemRepository.findByIdAndFamilyId(4L, FAMILY_ID)).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service.updateItemDoneStatus(4L, new UpdateExpenserItemDoneStatusDto(true)))
      .isInstanceOfSatisfying(ResponseStatusException.class, e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
    verify(itemRepository, never()).save(any());
  }

  @Test
  void deleteItemDeletesOnlyWithinFamily() {
    service.deleteItem(4L);

    verify(itemRepository).deleteByIdAndFamilyId(4L, FAMILY_ID);
    verify(itemRepository, never()).deleteById(any());
  }

  @Test
  void deleteAllItemsDeletesOnlyFamilyItems() {
    service.deleteAllItems();

    verify(itemRepository).deleteAllByFamilyId(FAMILY_ID);
    verify(itemRepository, never()).deleteAll();
    verify(currentUserProvider, times(1)).currentFamilyId();
  }

  @Test
  void deleteAllItemsDoesNotTouchBudget() {
    service.deleteAllItems();

    verifyNoInteractions(budgetRepository);
  }
}
