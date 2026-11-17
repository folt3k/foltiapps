package folti.apps.homebudget;

import folti.apps.homebudget.dto.UpsertHomeBudgetItemDto;
import folti.apps.homebudget.entity.HomeBudgetCategory;
import folti.apps.homebudget.entity.HomeBudgetItem;
import folti.apps.homebudget.repository.HomeBudgetItemRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.TimeZone;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class HomeBudgetServiceTest {
  @Mock
  private HomeBudgetItemRepository itemRepository;

  private HomeBudgetService service;
  private TimeZone defaultTimeZone;

  @BeforeEach
  void setUp() {
    service = new HomeBudgetService(itemRepository, new HomeBudgetMapperImpl());
    defaultTimeZone = TimeZone.getDefault();
  }

  @AfterEach
  void tearDown() {
    TimeZone.setDefault(defaultTimeZone);
  }

  private static HomeBudgetItem item(Long id, String name, String amount, HomeBudgetCategory category, LocalDate spentOn) {
    var item = new HomeBudgetItem();
    item.setId(id);
    item.setName(name);
    item.setAmount(new BigDecimal(amount));
    item.setCategory(category);
    item.setSpentOn(spentOn);
    return item;
  }

  private static void assertStatus(Runnable action, HttpStatus status, String reason) {
    assertThatThrownBy(action::run)
      .isInstanceOfSatisfying(ResponseStatusException.class, e -> {
        assertThat(e.getStatusCode()).isEqualTo(status);
        assertThat(e.getReason()).isEqualTo(reason);
      });
  }

  @ParameterizedTest
  @CsvSource({
    "2026, 11, 2026-11-01, 2026-11-30",
    "2026, 1, 2026-01-01, 2026-01-31",
    "2026, 12, 2026-12-01, 2026-12-31",
    "2024, 2, 2024-02-01, 2024-02-29",
    "2026, 2, 2026-02-01, 2026-02-28"
  })
  void findItemsUsesWholeMonthRange(int year, int month, LocalDate from, LocalDate to) {
    var items = List.of(item(1L, "Czynsz", "100.00", HomeBudgetCategory.FIXED_COSTS, from));
    when(itemRepository.findAllBySpentOnBetweenOrderByIdAsc(from, to)).thenReturn(items);

    assertThat(service.findItems(year, month)).isSameAs(items);
  }

  @ParameterizedTest
  @ValueSource(ints = {0, 13, -1})
  void findItemsRejectsInvalidMonth(int month) {
    assertStatus(() -> service.findItems(2026, month), HttpStatus.BAD_REQUEST, "Niepoprawny miesiąc.");
    verifyNoInteractions(itemRepository);
  }

  @Test
  void createItemSetsUtcDateAndNormalizesData() {
    TimeZone.setDefault(TimeZone.getTimeZone("Pacific/Kiritimati"));
    when(itemRepository.save(any(HomeBudgetItem.class))).thenAnswer(inv -> inv.getArgument(0));

    var before = LocalDate.now(ZoneOffset.UTC);
    var result = service.createItem(new UpsertHomeBudgetItemDto("  Kawa  ", new BigDecimal("12.345"), HomeBudgetCategory.ENTERTAINMENT));
    var after = LocalDate.now(ZoneOffset.UTC);

    var captor = ArgumentCaptor.forClass(HomeBudgetItem.class);
    verify(itemRepository).save(captor.capture());
    var saved = captor.getValue();
    assertThat(saved).isSameAs(result);
    assertThat(saved.getId()).isNull();
    assertThat(saved.getName()).isEqualTo("Kawa");
    assertThat(saved.getAmount()).isEqualTo(new BigDecimal("12.35"));
    assertThat(saved.getCategory()).isEqualTo(HomeBudgetCategory.ENTERTAINMENT);
    assertThat(saved.getSpentOn()).isBetween(before, after);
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
    when(itemRepository.save(any(HomeBudgetItem.class))).thenAnswer(inv -> inv.getArgument(0));

    var result = service.createItem(new UpsertHomeBudgetItemDto("A", new BigDecimal(input), HomeBudgetCategory.UNEXPECTED));

    assertThat(result.getAmount()).isEqualTo(new BigDecimal(expected));
    assertThat(result.getAmount().scale()).isEqualTo(2);
  }

  @ParameterizedTest
  @NullAndEmptySource
  @ValueSource(strings = {"   ", "\t\n"})
  void createItemRejectsBlankName(String name) {
    assertStatus(
      () -> service.createItem(new UpsertHomeBudgetItemDto(name, BigDecimal.TEN, HomeBudgetCategory.FIXED_COSTS)),
      HttpStatus.BAD_REQUEST,
      "Nazwa jest wymagana."
    );
    verify(itemRepository, never()).save(any());
  }

  @ParameterizedTest
  @ValueSource(strings = {"0", "0.00", "-1", "-0.01"})
  void createItemRejectsNonPositiveAmount(String amount) {
    assertStatus(
      () -> service.createItem(new UpsertHomeBudgetItemDto("A", new BigDecimal(amount), HomeBudgetCategory.FIXED_COSTS)),
      HttpStatus.BAD_REQUEST,
      "Kwota musi być większa od zera."
    );
    verify(itemRepository, never()).save(any());
  }

  @Test
  void createItemRejectsNullAmount() {
    assertStatus(
      () -> service.createItem(new UpsertHomeBudgetItemDto("A", null, HomeBudgetCategory.FIXED_COSTS)),
      HttpStatus.BAD_REQUEST,
      "Kwota musi być większa od zera."
    );
    verify(itemRepository, never()).save(any());
  }

  @Test
  void createItemRejectsMissingCategory() {
    assertStatus(
      () -> service.createItem(new UpsertHomeBudgetItemDto("A", BigDecimal.ONE, null)),
      HttpStatus.BAD_REQUEST,
      "Kategoria jest wymagana."
    );
    verify(itemRepository, never()).save(any());
  }

  @Test
  void updateItemChangesDataButKeepsIdAndSpentOn() {
    var spentOn = LocalDate.of(2025, 3, 14);
    var existing = item(5L, "Stare", "1.00", HomeBudgetCategory.FIXED_COSTS, spentOn);
    when(itemRepository.findById(5L)).thenReturn(Optional.of(existing));
    when(itemRepository.save(any(HomeBudgetItem.class))).thenAnswer(inv -> inv.getArgument(0));

    var result = service.updateItem(5L, new UpsertHomeBudgetItemDto(" Kino ", new BigDecimal("30.555"), HomeBudgetCategory.CULTURE_DEVELOPMENT));

    verify(itemRepository).save(existing);
    assertThat(result).isSameAs(existing);
    assertThat(result.getId()).isEqualTo(5L);
    assertThat(result.getName()).isEqualTo("Kino");
    assertThat(result.getAmount()).isEqualTo(new BigDecimal("30.56"));
    assertThat(result.getCategory()).isEqualTo(HomeBudgetCategory.CULTURE_DEVELOPMENT);
    assertThat(result.getSpentOn()).isEqualTo(spentOn);
  }

  @Test
  void updateItemReturnsNotFoundWhenMissing() {
    when(itemRepository.findById(9L)).thenReturn(Optional.empty());

    assertThatThrownBy(() -> service.updateItem(9L, new UpsertHomeBudgetItemDto("A", BigDecimal.ONE, HomeBudgetCategory.FIXED_COSTS)))
      .isInstanceOfSatisfying(ResponseStatusException.class, e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
    verify(itemRepository, never()).save(any());
  }

  @Test
  void updateItemValidatesData() {
    var existing = item(5L, "Stare", "1.00", HomeBudgetCategory.FIXED_COSTS, LocalDate.of(2025, 3, 14));
    when(itemRepository.findById(5L)).thenReturn(Optional.of(existing));

    assertStatus(
      () -> service.updateItem(5L, new UpsertHomeBudgetItemDto("  ", BigDecimal.ONE, HomeBudgetCategory.FIXED_COSTS)),
      HttpStatus.BAD_REQUEST,
      "Nazwa jest wymagana."
    );
    assertThat(existing.getName()).isEqualTo("Stare");
    verify(itemRepository, never()).save(any());
  }

  @Test
  void createItemAcceptsNameWithMaxLength() {
    when(itemRepository.save(any(HomeBudgetItem.class))).thenAnswer(inv -> inv.getArgument(0));
    var name = "a".repeat(255);

    var result = service.createItem(new UpsertHomeBudgetItemDto("  " + name + "  ", BigDecimal.ONE, HomeBudgetCategory.FIXED_COSTS));

    assertThat(result.getName()).isEqualTo(name);
  }

  @Test
  void createItemRejectsTooLongName() {
    assertStatus(
      () -> service.createItem(new UpsertHomeBudgetItemDto("a".repeat(256), BigDecimal.ONE, HomeBudgetCategory.FIXED_COSTS)),
      HttpStatus.BAD_REQUEST,
      "Nazwa jest za długa."
    );
    verify(itemRepository, never()).save(any());
  }

  @ParameterizedTest
  @ValueSource(strings = {"0.004", "0.001", "-0.004"})
  void createItemRejectsAmountRoundedToZero(String amount) {
    assertStatus(
      () -> service.createItem(new UpsertHomeBudgetItemDto("A", new BigDecimal(amount), HomeBudgetCategory.FIXED_COSTS)),
      HttpStatus.BAD_REQUEST,
      "Kwota musi być większa od zera."
    );
    verify(itemRepository, never()).save(any());
  }

  @ParameterizedTest
  @CsvSource({
    "9999999999.99, 9999999999.99",
    "9999999999.994, 9999999999.99"
  })
  void createItemAcceptsMaxAmount(String input, String expected) {
    when(itemRepository.save(any(HomeBudgetItem.class))).thenAnswer(inv -> inv.getArgument(0));

    var result = service.createItem(new UpsertHomeBudgetItemDto("A", new BigDecimal(input), HomeBudgetCategory.FIXED_COSTS));

    assertThat(result.getAmount()).isEqualTo(new BigDecimal(expected));
  }

  @ParameterizedTest
  @ValueSource(strings = {"9999999999.995", "10000000000", "1E+20"})
  void createItemRejectsTooLargeAmount(String amount) {
    assertStatus(
      () -> service.createItem(new UpsertHomeBudgetItemDto("A", new BigDecimal(amount), HomeBudgetCategory.FIXED_COSTS)),
      HttpStatus.BAD_REQUEST,
      "Kwota jest za duża."
    );
    verify(itemRepository, never()).save(any());
  }

  @Test
  void updateItemRejectsTooLongNameAndTooLargeAmount() {
    var existing = item(5L, "Stare", "1.00", HomeBudgetCategory.FIXED_COSTS, LocalDate.of(2025, 3, 14));
    when(itemRepository.findById(5L)).thenReturn(Optional.of(existing));

    assertStatus(
      () -> service.updateItem(5L, new UpsertHomeBudgetItemDto("a".repeat(256), BigDecimal.ONE, HomeBudgetCategory.FIXED_COSTS)),
      HttpStatus.BAD_REQUEST,
      "Nazwa jest za długa."
    );
    assertStatus(
      () -> service.updateItem(5L, new UpsertHomeBudgetItemDto("A", new BigDecimal("10000000000"), HomeBudgetCategory.FIXED_COSTS)),
      HttpStatus.BAD_REQUEST,
      "Kwota jest za duża."
    );
    assertThat(existing.getName()).isEqualTo("Stare");
    assertThat(existing.getAmount()).isEqualTo(new BigDecimal("1.00"));
    verify(itemRepository, never()).save(any());
  }

  @Test
  void deleteItemDeletesById() {
    service.deleteItem(3L);

    verify(itemRepository).deleteById(3L);
  }
}
