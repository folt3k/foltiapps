package folti.apps.homebudget;

import folti.apps.homebudget.dto.CreateHomeBudgetPeriodDto;
import folti.apps.homebudget.dto.UpsertHomeBudgetItemDto;
import folti.apps.homebudget.entity.HomeBudgetItem;
import folti.apps.homebudget.entity.HomeBudgetPeriod;
import folti.apps.homebudget.repository.HomeBudgetItemRepository;
import folti.apps.homebudget.repository.HomeBudgetPeriodRepository;
import folti.shared.user.CurrentUserProvider;
import jakarta.transaction.Transactional;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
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
  private final CurrentUserProvider currentUserProvider;

  public List<HomeBudgetPeriod> findPeriods() {
    return periodRepository.findAllByFamilyIdOrderByStartDateAsc(currentUserProvider.currentFamilyId());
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
    var familyId = currentUserProvider.currentFamilyId();
    if (
      periodRepository.existsByFamilyIdAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
        familyId,
        dto.endDate(),
        dto.startDate()
      )
    ) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "Okres nakłada się na istniejący okres.");
    }
    var period = new HomeBudgetPeriod();
    period.setStartDate(dto.startDate());
    period.setEndDate(dto.endDate());
    period.setFamilyId(familyId);
    return periodRepository.save(period);
  }

  public List<HomeBudgetItem> findItems(Long periodId) {
    var familyId = currentUserProvider.currentFamilyId();
    ensurePeriodExists(periodId, familyId);
    return itemRepository.findAllByPeriodIdAndFamilyIdOrderByCreatedAtAsc(periodId, familyId);
  }

  @Transactional
  public HomeBudgetItem createItem(Long periodId, UpsertHomeBudgetItemDto dto) {
    var familyId = currentUserProvider.currentFamilyId();
    ensurePeriodExists(periodId, familyId);
    var item = mapper.createItemFromDto(normalize(dto));
    item.setPeriodId(periodId);
    item.setFamilyId(familyId);
    item.setSpentOn(Instant.now());
    return itemRepository.save(item);
  }

  @Transactional
  public HomeBudgetItem updateItem(Long id, UpsertHomeBudgetItemDto dto) {
    var item = itemRepository
      .findByIdAndFamilyId(id, currentUserProvider.currentFamilyId())
      .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    mapper.updateItemFromDto(normalize(dto), item);
    return itemRepository.save(item);
  }

  @Transactional
  public void deleteItem(Long id) {
    itemRepository.deleteByIdAndFamilyId(id, currentUserProvider.currentFamilyId());
  }

  private void ensurePeriodExists(Long periodId, Long familyId) {
    if (!periodRepository.existsByIdAndFamilyId(periodId, familyId)) {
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
