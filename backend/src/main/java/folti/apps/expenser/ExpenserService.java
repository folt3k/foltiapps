package folti.apps.expenser;

import folti.apps.expenser.dto.CreateExpenserItemDto;
import folti.apps.expenser.dto.UpsertExpenserBudgetDto;
import folti.apps.expenser.entity.ExpenserBudget;
import folti.apps.expenser.entity.ExpenserItem;
import folti.apps.expenser.repository.ExpenserBudgetRepository;
import folti.apps.expenser.repository.ExpenserItemRepository;
import lombok.*;
import org.springframework.stereotype.Service;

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

  public List<ExpenserItem> findAllItems() {
    return expenserItemRepository.findAll();
  }

  public void saveItem(CreateExpenserItemDto dto) {
    var expenserItem = expenserMapper.createItemFromDto(dto);
    expenserItemRepository.save(expenserItem);
  }

  public void saveBudget(UpsertExpenserBudgetDto dto) {
    var budget = findExistingBudget().orElseGet(ExpenserBudget::new);
    budget.setValue(dto.value());
    expenserBudgetRepository.save(budget);
  }

  private Optional<ExpenserBudget> findExistingBudget() {
    return expenserBudgetRepository
      .findAll()
      .stream()
      .findFirst();
  }

}

//
//  public List<EmployeeTaskListDto> findAllTasks() {
//    return employeeTaskRepository.findAll().stream()
//      .map(employeeTaskMapper::toListDto)
//      .toList();
//  }
//
//  public Optional<Employee> findById(Long id) {
//    return employeeRepository.findById(id);
//  }
//
//  public EmployeeFullDto save(CreateEmployeeDto dto) {
//    Employee newEmployee = employeeMapper.createEmployeeFromDto(dto);
//    var savedEmployee = employeeRepository.save(newEmployee);
//
//    return employeeMapper.toFullDto(savedEmployee);
//  }
//
//  public EmployeeFullDto update(Long employeeId, UpdateEmployeeDto dto) {
//    Optional<Employee> employee = employeeRepository.findById(employeeId);
//
//    return employee.map(e -> {
//      employeeMapper.updateEmployeeFromDto(dto, e);
//      return employeeMapper.toFullDto(employeeRepository.save(e));
//    }).orElseThrow(() ->
//      new ResponseStatusException(HttpStatus.NOT_FOUND, "Employee was not found.")
//    );
//  }
//
//  @Transactional
//  public void deleteById(Long id) {
//    employeeRepository.deleteById(id);
//  }
