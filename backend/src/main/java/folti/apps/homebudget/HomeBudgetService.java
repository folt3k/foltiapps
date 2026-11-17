package folti.apps.homebudget;

import folti.apps.homebudget.dto.CreateHomeBudgetPeriodDto;
import folti.apps.homebudget.dto.UpsertHomeBudgetItemDto;
import folti.apps.homebudget.entity.HomeBudgetItem;
import folti.apps.homebudget.entity.HomeBudgetPeriod;
import folti.apps.homebudget.repository.HomeBudgetItemRepository;
import folti.apps.homebudget.repository.HomeBudgetPeriodRepository;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;

@RequiredArgsConstructor
@Service
public class HomeBudgetService {
  private static final int MAX_NAME_LENGTH = 255;
  private static final BigDecimal MIN_AMOUNT = new BigDecimal("0.005");
  private static final BigDecimal MAX_AMOUNT_EXCLUSIVE = new BigDecimal("9999999999.995");

  private final HomeBudgetItemRepository itemRepository;
  private final HomeBudgetPeriodRepository periodRepository;
  private final HomeBudgetMapper mapper;

  public List<HomeBudgetPeriod> findPeriods() {
    return periodRepository.findAllByOrderByStartDateAsc();
  }

  @Transactional
  public HomeBudgetPeriod createPeriod(CreateHomeBudgetPeriodDto dto) {
    if (dto.startDate() == null || dto.endDate() == null) {
      throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Daty okresu są wymagane.");
    }
    if (dto.startDate().isAfter(dto.endDate())) {
      throw new ResponseStatusException(
        HttpStatus.BAD_REQUEST,
        "Data początku musi być wcześniejsza lub równa dacie końca."
      );
    }
    if (periodRepository.existsByStartDateLessThanEqualAndEndDateGreaterThanEqual(dto.endDate(), dto.startDate())) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "Okres nakłada się na istniejący okres.");
    }
    var period = new HomeBudgetPeriod();
    period.setStartDate(dto.startDate());
    period.setEndDate(dto.endDate());
    return periodRepository.save(period);
  }

  public List<HomeBudgetItem> findItems(Long periodId) {
    ensurePeriodExists(periodId);
    return itemRepository.findAllByPeriodIdOrderByIdAsc(periodId);
  }

  @Transactional
  public HomeBudgetItem createItem(Long periodId, UpsertHomeBudgetItemDto dto) {
    ensurePeriodExists(periodId);
    var item = mapper.createItemFromDto(normalize(dto));
    item.setPeriodId(periodId);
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

  private void ensurePeriodExists(Long periodId) {
    if (!periodRepository.existsById(periodId)) {
      throw new ResponseStatusException(HttpStatus.NOT_FOUND);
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
