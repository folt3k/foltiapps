package folti.apps.expenser;

import folti.apps.expenser.dto.UpdateExpenserItemDoneStatusDto;
import folti.apps.expenser.dto.UpsertExpenserItemDto;
import folti.apps.expenser.dto.UpsertExpenserBudgetDto;
import folti.apps.expenser.entity.ExpenserBudget;
import folti.apps.expenser.entity.ExpenserItem;
import folti.apps.expenser.repository.ExpenserBudgetRepository;
import folti.apps.expenser.repository.ExpenserItemRepository;
import folti.shared.user.CurrentUserProvider;
import jakarta.transaction.Transactional;
import lombok.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

@RequiredArgsConstructor
@Service
public class ExpenserService {
  private final ExpenserItemRepository expenserItemRepository;
  private final ExpenserBudgetRepository expenserBudgetRepository;
  private final ExpenserMapper expenserMapper;
  private final CurrentUserProvider currentUserProvider;

  public long findBudget() {
    var budget = findExistingBudget(currentUserProvider.currentFamilyId()).orElseGet(ExpenserBudget::new);
    return expenserMapper.toBudgetValue(budget);
  }

  public void saveBudget(UpsertExpenserBudgetDto dto) {
    var familyId = currentUserProvider.currentFamilyId();
    var budget = findExistingBudget(familyId).orElseGet(() -> {
      var created = new ExpenserBudget();
      created.setFamilyId(familyId);
      return created;
    });
    budget.setValue(dto.value());
    expenserBudgetRepository.save(budget);
  }

  public List<ExpenserItem> findAllItems() {
    return expenserItemRepository.findAllByFamilyIdOrderByCreatedAtAsc(currentUserProvider.currentFamilyId());
  }

  public ExpenserItem saveItem(UpsertExpenserItemDto dto) {
    var item = expenserMapper.createItemFromDto(dto);
    item.setFamilyId(currentUserProvider.currentFamilyId());
    return expenserItemRepository.save(item);
  }

  @Transactional
  public void updateItem(Long id, UpsertExpenserItemDto dto) {
    var item = expenserItemRepository
      .findByIdAndFamilyId(id, currentUserProvider.currentFamilyId())
      .orElseThrow(() ->  new ResponseStatusException(HttpStatus.NOT_FOUND));

    expenserMapper.updateItemFromDto(dto, item);
    expenserItemRepository.save(item);
  }

  @Transactional
  public void updateItemDoneStatus(Long id, UpdateExpenserItemDoneStatusDto dto) {
    var item = expenserItemRepository
      .findByIdAndFamilyId(id, currentUserProvider.currentFamilyId())
      .orElseThrow(() ->  new ResponseStatusException(HttpStatus.NOT_FOUND));

    expenserMapper.updateItemDoneStatus(dto, item);
    expenserItemRepository.save(item);
  }

  @Transactional
  public void deleteItem(Long id) {
    expenserItemRepository.deleteByIdAndFamilyId(id, currentUserProvider.currentFamilyId());
  }

  @Transactional
  public void deleteAllItems() {
    expenserItemRepository.deleteAllByFamilyId(currentUserProvider.currentFamilyId());
  }

  private Optional<ExpenserBudget> findExistingBudget(Long familyId) {
    return expenserBudgetRepository.findFirstByFamilyIdOrderByCreatedAtAsc(familyId);
  }
}
