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

import java.math.RoundingMode;
import java.time.Instant;
import java.util.List;

@RequiredArgsConstructor
@Service
public class HomeBudgetService {
  private final HomeBudgetItemRepository itemRepository;
  private final HomeBudgetPeriodRepository periodRepository;
  private final HomeBudgetMapper mapper;
  private final CurrentUserProvider currentUserProvider;

  public List<HomeBudgetPeriod> findPeriods() {
    return periodRepository.findAllByFamilyIdOrderByStartDateAsc(currentUserProvider.currentFamilyId());
  }

  @Transactional
  public HomeBudgetPeriod createPeriod(CreateHomeBudgetPeriodDto dto) {
    var familyId = currentUserProvider.currentFamilyId();
    if (
      periodRepository.existsByFamilyIdAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
        familyId,
        dto.getEndDate(),
        dto.getStartDate()
      )
    ) {
      throw new ResponseStatusException(HttpStatus.CONFLICT, "Okres nakłada się na istniejący okres.");
    }
    var period = new HomeBudgetPeriod();
    period.setStartDate(dto.getStartDate());
    period.setEndDate(dto.getEndDate());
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
    return new UpsertHomeBudgetItemDto(dto.name(), dto.amount().setScale(2, RoundingMode.HALF_UP), dto.category());
  }
}
