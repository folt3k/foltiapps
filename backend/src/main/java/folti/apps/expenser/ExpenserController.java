package folti.apps.expenser;

import folti.apps.expenser.dto.CreateExpenserItemDto;
import folti.apps.expenser.dto.UpsertExpenserBudgetDto;
import folti.apps.expenser.entity.ExpenserItem;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RequiredArgsConstructor
@RestController
@RequestMapping("/api/expenser")
public class ExpenserController {
  private final ExpenserService expenserService;

  @GetMapping("/budget")
  long findBudget() {
    return this.expenserService.findBudget();
  }

  @PostMapping("/budget")
  void create(@RequestBody UpsertExpenserBudgetDto dto) {
    this.expenserService.saveBudget(dto);
  }

  @GetMapping("/items")
  List<ExpenserItem> findAllItems() {
    return this.expenserService.findAllItems();
  }

  @PostMapping("/items")
  void create(@RequestBody CreateExpenserItemDto dto) {
    this.expenserService.saveItem(dto);
  }
//
//  @GetMapping("/employees/tasks")
//  List<EmployeeTaskListDto> findAllTasks() {
//    return employeeService.findAllTasks();
//  }
//
//  @GetMapping("/employees/{employeeId}")
//  Employee findById(@PathVariable Long employeeId) {
//    Optional<Employee> employee = this.employeeService.findById(employeeId);
//
//    if (employee.isEmpty()) {
//      throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Employee was not found.");
//    }
//
//    return employee.get();
//  }
//
//  @DeleteMapping("/employees/{employeeId}")
//  void deleteById(@PathVariable Long employeeId) {
//    this.employeeService.deleteById(employeeId);
//  }
//
//  @PutMapping("/employees/{employeeId}")
//  EmployeeFullDto update(@PathVariable Long employeeId, @RequestBody UpdateEmployeeDto dto) {
//    return this.employeeService.update(employeeId, dto);
//  }
//
//
//  @PostMapping("/employees")
//  EmployeeFullDto create(@RequestBody CreateEmployeeDto dto) {
//    return this.employeeService.save(dto);
//  }
}
