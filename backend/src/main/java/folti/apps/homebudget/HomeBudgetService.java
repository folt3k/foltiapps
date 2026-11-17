package folti.apps.homebudget;

import folti.apps.homebudget.dto.UpsertHomeBudgetItemDto;
import folti.apps.homebudget.entity.HomeBudgetItem;
import folti.apps.homebudget.repository.HomeBudgetItemRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.DateTimeException;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.util.List;

@RequiredArgsConstructor
@Service
public class HomeBudgetService {
  private static final int MAX_NAME_LENGTH = 255;
  private static final BigDecimal MIN_AMOUNT = new BigDecimal("0.005");
  private static final BigDecimal MAX_AMOUNT_EXCLUSIVE = new BigDecimal("9999999999.995");

  private final HomeBudgetItemRepository itemRepository;
  private final HomeBudgetMapper mapper;

  public List<HomeBudgetItem> findItems(int year, int month) {
    var yearMonth = toYearMonth(year, month);
    return itemRepository.findAllBySpentOnBetweenOrderByIdAsc(yearMonth.atDay(1), yearMonth.atEndOfMonth());
  }

  @Transactional
  public HomeBudgetItem createItem(UpsertHomeBudgetItemDto dto) {
    var item = mapper.createItemFromDto(normalize(dto));
    item.setSpentOn(LocalDate.now(ZoneOffset.UTC));
    return itemRepository.save(item);
  }

  @Transactional
  public HomeBudgetItem updateItem(Long id, UpsertHomeBudgetItemDto dto) {
    var item = itemRepository
      .findById(id)
      .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    mapper.updateItemFromDto(normalize(dto), item);
    return itemRepository.save(item);
  }

  public void deleteItem(Long id) {
    itemRepository.deleteById(id);
  }

  private YearMonth toYearMonth(int year, int month) {
    try {
      return YearMonth.of(year, month);
    } catch (DateTimeException e) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Niepoprawny miesiąc.");
    }
  }

  private UpsertHomeBudgetItemDto normalize(UpsertHomeBudgetItemDto dto) {
    var name = dto.name() == null ? "" : dto.name().trim();
    if (name.isEmpty()) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Nazwa jest wymagana.");
    }
    if (name.length() > MAX_NAME_LENGTH) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Nazwa jest za długa.");
    }
    var rawAmount = dto.amount();
    if (rawAmount == null || rawAmount.signum() <= 0 || rawAmount.compareTo(MIN_AMOUNT) < 0) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Kwota musi być większa od zera.");
    }
    if (rawAmount.compareTo(MAX_AMOUNT_EXCLUSIVE) >= 0) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Kwota jest za duża.");
    }
    var amount = rawAmount.setScale(2, RoundingMode.HALF_UP);
    if (dto.category() == null) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Kategoria jest wymagana.");
    }
    return new UpsertHomeBudgetItemDto(name, amount, dto.category());
  }
}
