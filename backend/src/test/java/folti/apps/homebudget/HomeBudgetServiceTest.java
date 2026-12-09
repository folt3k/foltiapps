package folti.apps.homebudget;

import folti.apps.homebudget.dto.CreateHomeBudgetPeriodDto;
import folti.apps.homebudget.dto.UpsertHomeBudgetItemDto;
import folti.apps.homebudget.entity.HomeBudgetCategory;
import folti.apps.homebudget.entity.HomeBudgetItem;
import folti.apps.homebudget.entity.HomeBudgetPeriod;
import folti.apps.homebudget.repository.HomeBudgetItemRepository;
import folti.apps.homebudget.repository.HomeBudgetPeriodRepository;
import folti.shared.user.CurrentUserProvider;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.TimeZone;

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
class HomeBudgetServiceTest {
  private static final Long PERIOD_ID = 7L;
  private static final Long FAMILY_ID = 10L;

  @Mock
  private HomeBudgetItemRepository itemRepository;

  @Mock
  private HomeBudgetPeriodRepository periodRepository;

  @Mock
  private CurrentUserProvider currentUserProvider;

  private HomeBudgetService service;
  private TimeZone defaultTimeZone;

  @BeforeEach
  void setUp() {
    service = new HomeBudgetService(itemRepository, periodRepository, new HomeBudgetMapperImpl(), currentUserProvider);
    lenient().when(currentUserProvider.currentFamilyId()).thenReturn(FAMILY_ID);
    defaultTimeZone = TimeZone.getDefault();
  }

  @AfterEach
  void tearDown() {
    TimeZone.setDefault(defaultTimeZone);
  }

  private static HomeBudgetItem item(Long id, String name, String amount, HomeBudgetCategory category, Instant spentOn) {
    var item = new HomeBudgetItem();
    item.setId(id);
    item.setName(name);
    item.setAmount(new BigDecimal(amount));
    item.setCategory(category);
    item.setSpentOn(spentOn);
    item.setPeriodId(PERIOD_ID);
    item.setFamilyId(FAMILY_ID);
    return item;
  }

  private void periodExists() {
    when(periodRepository.existsByIdAndFamilyId(PERIOD_ID, FAMILY_ID)).thenReturn(true);
  }

  private static HomeBudgetPeriod period(Long id, String start, String end) {
    var period = new HomeBudgetPeriod();
    period.setId(id);
    period.setStartDate(LocalDate.parse(start));
    period.setEndDate(LocalDate.parse(end));
    return period;
  }

  private static void assertStatus(Runnable action, HttpStatus status, String reason) {
    assertThatThrownBy(action::run)
      .isInstanceOfSatisfying(ResponseStatusException.class, e -> {
        assertThat(e.getStatusCode()).isEqualTo(status);
        assertThat(e.getReason()).isEqualTo(reason);
      });
  }

  @Test
  void findPeriodsReturnsPeriodsSortedByRepository() {
    var periods = List.of(period(1L, "2026-10-13", "2026-11-14"));
    when(periodRepository.findAllByFamilyIdOrderByStartDateAsc(FAMILY_ID)).thenReturn(periods);

    assertThat(service.findPeriods()).isSameAs(periods);
  }

  @ParameterizedTest
  @CsvSource({
    "2026-10-13, 2026-11-14",
    "2026-11-15, 2026-11-15",
    "2025-12-31, 2026-01-01"
  })
  void createPeriodSavesPeriodWhenNoOverlap(LocalDate start, LocalDate end) {
    when(periodRepository.existsByFamilyIdAndStartDateLessThanEqualAndEndDateGreaterThanEqual(FAMILY_ID, end, start)).thenReturn(false);
    when(periodRepository.save(any(HomeBudgetPeriod.class))).thenAnswer(inv -> inv.getArgument(0));

    var result = service.createPeriod(new CreateHomeBudgetPeriodDto(start, end));

    var captor = ArgumentCaptor.forClass(HomeBudgetPeriod.class);
    verify(periodRepository).save(captor.capture());
    assertThat(captor.getValue()).isSameAs(result);
    assertThat(result.getId()).isNull();
    assertThat(result.getStartDate()).isEqualTo(start);
    assertThat(result.getEndDate()).isEqualTo(end);
    assertThat(result.getFamilyId()).isEqualTo(FAMILY_ID);
  }

  @Test
  void createPeriodChecksOverlapWithInclusiveBoundaries() {
    var start = LocalDate.of(2026, 11, 15);
    var end = LocalDate.of(2026, 12, 14);
    when(periodRepository.existsByFamilyIdAndStartDateLessThanEqualAndEndDateGreaterThanEqual(FAMILY_ID, end, start)).thenReturn(true);

    assertStatus(
      () -> service.createPeriod(new CreateHomeBudgetPeriodDto(start, end)),
      HttpStatus.CONFLICT,
      "Okres nakłada się na istniejący okres."
    );
    verify(periodRepository).existsByFamilyIdAndStartDateLessThanEqualAndEndDateGreaterThanEqual(FAMILY_ID, end, start);
    verify(periodRepository, never()).save(any());
  }

  @Test
  void findItemsReturnsItemsOfPeriod() {
    periodExists();
    var items = List.of(item(1L, "Rent", "100.00", HomeBudgetCategory.FIXED_COSTS, Instant.parse("2026-11-01T10:00:00Z")));
    when(itemRepository.findAllByPeriodIdAndFamilyIdOrderByCreatedAtAsc(PERIOD_ID, FAMILY_ID)).thenReturn(items);

    assertThat(service.findItems(PERIOD_ID)).isSameAs(items);
    verify(currentUserProvider, times(1)).currentFamilyId();
  }

  @Test
  void findItemsReturnsNotFoundForMissingPeriod() {
    when(periodRepository.existsByIdAndFamilyId(99L, FAMILY_ID)).thenReturn(false);

    assertThatThrownBy(() -> service.findItems(99L))
      .isInstanceOfSatisfying(ResponseStatusException.class, e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
    verifyNoInteractions(itemRepository);
  }

  @Test
  void createItemReturnsNotFoundForMissingPeriod() {
    when(periodRepository.existsByIdAndFamilyId(99L, FAMILY_ID)).thenReturn(false);

    assertThatThrownBy(() -> service.createItem(99L, new UpsertHomeBudgetItemDto("A", BigDecimal.ONE, HomeBudgetCategory.FIXED_COSTS)))
      .isInstanceOfSatisfying(ResponseStatusException.class, e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
    verifyNoInteractions(itemRepository);
  }

  @Test
  void createItemSetsUtcDateAndNormalizesData() {
    periodExists();
    TimeZone.setDefault(TimeZone.getTimeZone("Pacific/Kiritimati"));
    when(itemRepository.save(any(HomeBudgetItem.class))).thenAnswer(inv -> inv.getArgument(0));

    var before = Instant.now();
    var result = service.createItem(PERIOD_ID, new UpsertHomeBudgetItemDto("  Coffee  ", new BigDecimal("12.345"), HomeBudgetCategory.ENTERTAINMENT));
    var after = Instant.now();

    var captor = ArgumentCaptor.forClass(HomeBudgetItem.class);
    verify(itemRepository).save(captor.capture());
    var saved = captor.getValue();
    assertThat(saved).isSameAs(result);
    assertThat(saved.getId()).isNull();
    assertThat(saved.getName()).isEqualTo("Coffee");
    assertThat(saved.getAmount()).isEqualTo(new BigDecimal("12.35"));
    assertThat(saved.getCategory()).isEqualTo(HomeBudgetCategory.ENTERTAINMENT);
    assertThat(saved.getSpentOn()).isBetween(before, after);
    assertThat(saved.getPeriodId()).isEqualTo(PERIOD_ID);
    assertThat(saved.getFamilyId()).isEqualTo(FAMILY_ID);
    verify(currentUserProvider, times(1)).currentFamilyId();
  }

  @ParameterizedTest
  @CsvSource({
    "10, 10.00",
    "10.5, 10.50",
    "0.005, 0.01",
    "1.004, 1.00",
    "2.675, 2.68",
    "0.01, 0.01"
  })
  void createItemRoundsAmountHalfUpToScale2(String input, String expected) {
    periodExists();
    when(itemRepository.save(any(HomeBudgetItem.class))).thenAnswer(inv -> inv.getArgument(0));

    var result = service.createItem(PERIOD_ID, new UpsertHomeBudgetItemDto("A", new BigDecimal(input), HomeBudgetCategory.UNEXPECTED));

    assertThat(result.getAmount()).isEqualTo(new BigDecimal(expected));
    assertThat(result.getAmount().scale()).isEqualTo(2);
  }

  @Test
  void updateItemChangesDataButKeepsIdAndSpentOn() {
    var spentOn = Instant.parse("2025-03-14T10:00:00Z");
    var existing = item(5L, "Stare", "1.00", HomeBudgetCategory.FIXED_COSTS, spentOn);
    when(itemRepository.findByIdAndFamilyId(5L, FAMILY_ID)).thenReturn(Optional.of(existing));
    when(itemRepository.save(any(HomeBudgetItem.class))).thenAnswer(inv -> inv.getArgument(0));

    var result = service.updateItem(5L, new UpsertHomeBudgetItemDto(" Cinema ", new BigDecimal("30.555"), HomeBudgetCategory.CULTURE_DEVELOPMENT));

    verify(itemRepository).save(existing);
    assertThat(result).isSameAs(existing);
    assertThat(result.getId()).isEqualTo(5L);
    assertThat(result.getName()).isEqualTo("Cinema");
    assertThat(result.getAmount()).isEqualTo(new BigDecimal("30.56"));
    assertThat(result.getCategory()).isEqualTo(HomeBudgetCategory.CULTURE_DEVELOPMENT);
    assertThat(result.getSpentOn()).isEqualTo(spentOn);
    assertThat(result.getPeriodId()).isEqualTo(PERIOD_ID);
    assertThat(result.getFamilyId()).isEqualTo(FAMILY_ID);
  }

  @Test
  void updateItemReturnsNotFoundWhenMissing() {
    when(itemRepository.findByIdAndFamilyId(9L, FAMILY_ID)).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service.updateItem(9L, new UpsertHomeBudgetItemDto("A", BigDecimal.ONE, HomeBudgetCategory.FIXED_COSTS)))
      .isInstanceOfSatisfying(ResponseStatusException.class, e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
    verify(itemRepository, never()).save(any());
  }

  @Test
  void createItemAcceptsNameWithMaxLength() {
    periodExists();
    when(itemRepository.save(any(HomeBudgetItem.class))).thenAnswer(inv -> inv.getArgument(0));
    var name = "a".repeat(255);

    var result = service.createItem(PERIOD_ID, new UpsertHomeBudgetItemDto("  " + name + "  ", BigDecimal.ONE, HomeBudgetCategory.FIXED_COSTS));

    assertThat(result.getName()).isEqualTo(name);
  }

  @ParameterizedTest
  @CsvSource({
    "9999999999.99, 9999999999.99",
    "9999999999.994, 9999999999.99"
  })
  void createItemAcceptsMaxAmount(String input, String expected) {
    periodExists();
    when(itemRepository.save(any(HomeBudgetItem.class))).thenAnswer(inv -> inv.getArgument(0));

    var result = service.createItem(PERIOD_ID, new UpsertHomeBudgetItemDto("A", new BigDecimal(input), HomeBudgetCategory.FIXED_COSTS));

    assertThat(result.getAmount()).isEqualTo(new BigDecimal(expected));
  }

  @Test
  void deleteItemDeletesById() {
    when(itemRepository.deleteByIdAndFamilyId(3L, FAMILY_ID)).thenReturn(1L);

    service.deleteItem(3L);

    verify(itemRepository).deleteByIdAndFamilyId(3L, FAMILY_ID);
    verify(itemRepository, never()).deleteById(any());
  }

  @Test
  void deleteItemReturnsNotFoundWhenNothingDeleted() {
    when(itemRepository.deleteByIdAndFamilyId(3L, FAMILY_ID)).thenReturn(0L);

    assertThatThrownBy(() -> service.deleteItem(3L))
      .isInstanceOfSatisfying(ResponseStatusException.class, e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
  }

  @Test
  void createPeriodChecksOverlapOnlyWithinFamily() {
    var start = LocalDate.of(2026, 11, 15);
    var end = LocalDate.of(2026, 12, 14);
    when(periodRepository.existsByFamilyIdAndStartDateLessThanEqualAndEndDateGreaterThanEqual(FAMILY_ID, end, start)).thenReturn(false);
    when(periodRepository.save(any(HomeBudgetPeriod.class))).thenAnswer(inv -> inv.getArgument(0));

    service.createPeriod(new CreateHomeBudgetPeriodDto(start, end));

    verify(periodRepository).existsByFamilyIdAndStartDateLessThanEqualAndEndDateGreaterThanEqual(FAMILY_ID, end, start);
  }

  @Test
  void createItemReturnsNotFoundForPeriodOfOtherFamily() {
    when(periodRepository.existsByIdAndFamilyId(PERIOD_ID, FAMILY_ID)).thenReturn(false);

    assertThatThrownBy(() -> service.createItem(PERIOD_ID, new UpsertHomeBudgetItemDto("A", BigDecimal.ONE, HomeBudgetCategory.FIXED_COSTS)))
      .isInstanceOfSatisfying(ResponseStatusException.class, e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
    verify(periodRepository, never()).existsById(any());
    verifyNoInteractions(itemRepository);
  }

  @Test
  void updateItemKeepsFamilyId() {
    var existing = item(5L, "Stare", "1.00", HomeBudgetCategory.FIXED_COSTS, Instant.parse("2025-03-14T10:00:00Z"));
    when(itemRepository.findByIdAndFamilyId(5L, FAMILY_ID)).thenReturn(Optional.of(existing));
    when(itemRepository.save(any(HomeBudgetItem.class))).thenAnswer(inv -> inv.getArgument(0));

    var result = service.updateItem(5L, new UpsertHomeBudgetItemDto("Nowe", BigDecimal.ONE, HomeBudgetCategory.FIXED_COSTS));

    assertThat(result.getFamilyId()).isEqualTo(FAMILY_ID);
    verify(itemRepository, never()).findById(any());
  }
}
