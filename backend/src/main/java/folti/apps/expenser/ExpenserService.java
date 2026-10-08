package folti.apps.expenser;

import folti.apps.expenser.dto.UpdateExpenserItemDoneStatusDto;
import folti.apps.expenser.dto.UpsertExpenserItemDto;
import folti.apps.expenser.dto.UpsertExpenserBudgetDto;
import folti.apps.expenser.entity.ExpenserBudget;
import folti.apps.expenser.entity.ExpenserItem;
import folti.apps.expenser.repository.ExpenserBudgetRepository;
import folti.apps.expenser.repository.ExpenserItemRepository;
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

  public long findBudget() {
    var budget = findExistingBudget().orElseGet(ExpenserBudget::new);
    return expenserMapper.toBudgetValue(budget);
  }

  public void saveBudget(UpsertExpenserBudgetDto dto) {
    var budget = findExistingBudget().orElseGet(ExpenserBudget::new);
    budget.setValue(dto.value());
    expenserBudgetRepository.save(budget);
  }

  public List<ExpenserItem> findAllItems() {
    return expenserItemRepository.findAll();
  }

  public ExpenserItem saveItem(UpsertExpenserItemDto dto) {
    var item = expenserMapper.createItemFromDto(dto);
    return expenserItemRepository.save(item);
  }

  @Transactional
  public void updateItem(Long id, UpsertExpenserItemDto dto) {
    var item = expenserItemRepository
      .findById(id)
      .orElseThrow(() ->  new ResponseStatusException(HttpStatus.NOT_FOUND));

    expenserMapper.updateItemFromDto(dto, item);
    expenserItemRepository.save(item);
  }

  @Transactional
  public void updateItemDoneStatus(Long id, UpdateExpenserItemDoneStatusDto dto) {
    var item = expenserItemRepository
      .findById(id)
      .orElseThrow(() ->  new ResponseStatusException(HttpStatus.NOT_FOUND));

    expenserMapper.updateItemDoneStatus(dto, item);
    expenserItemRepository.save(item);
  }

  public void deleteItem(Long id) {
    expenserItemRepository.deleteById(id);
  }

  private Optional<ExpenserBudget> findExistingBudget() {
    return expenserBudgetRepository
      .findAll()
      .stream()
      .findFirst();
  }
}
