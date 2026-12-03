package folti.apps.shared;

import folti.apps.expenser.entity.ExpenserBudget;
import folti.apps.expenser.entity.ExpenserItem;
import folti.apps.homebudget.entity.HomeBudgetItem;
import folti.apps.homebudget.entity.HomeBudgetPeriod;
import folti.apps.shoppinglist.entity.ShoppingListItem;
import folti.apps.todolist.entity.TodoSection;
import folti.apps.todolist.entity.TodoTask;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;

import static org.assertj.core.api.Assertions.assertThat;

class FamilyIdJsonIgnoreTest {
  private final JsonMapper mapper = JsonMapper.builder().build();

  private void assertNoFamilyId(Object entity) {
    var json = mapper.writeValueAsString(entity);
    assertThat(json).doesNotContain("familyId").doesNotContain("family_id");
  }

  @Test
  void familyIdIsNotSerialized() {
    var budget = new ExpenserBudget();
    budget.setFamilyId(1L);
    var expenserItem = new ExpenserItem();
    expenserItem.setFamilyId(1L);
    var homeBudgetItem = new HomeBudgetItem();
    homeBudgetItem.setFamilyId(1L);
    var period = new HomeBudgetPeriod();
    period.setFamilyId(1L);
    var shoppingItem = new ShoppingListItem();
    shoppingItem.setFamilyId(1L);
    var section = new TodoSection();
    section.setFamilyId(1L);
    var task = new TodoTask();
    task.setFamilyId(1L);

    assertNoFamilyId(budget);
    assertNoFamilyId(expenserItem);
    assertNoFamilyId(homeBudgetItem);
    assertNoFamilyId(period);
    assertNoFamilyId(shoppingItem);
    assertNoFamilyId(section);
    assertNoFamilyId(task);
  }

  @Test
  void familyIdIsIgnoredOnDeserialization() {
    var item = mapper.readValue("{\"id\":1,\"name\":\"Mleko\",\"familyId\":99}", ShoppingListItem.class);

    assertThat(item.getName()).isEqualTo("Mleko");
    assertThat(item.getFamilyId()).isNull();
  }
}
