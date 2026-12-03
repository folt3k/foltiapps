package folti.apps.shared;

import folti.apps.expenser.entity.ExpenserBudget;
import folti.apps.expenser.entity.ExpenserItem;
import folti.apps.homebudget.entity.HomeBudgetItem;
import folti.apps.homebudget.entity.HomeBudgetPeriod;
import folti.apps.shoppinglist.entity.ShoppingListItem;
import folti.apps.todolist.entity.TodoSection;
import folti.apps.todolist.entity.TodoTask;
import folti.shared.user.entity.User;
import jakarta.persistence.Column;
import org.hibernate.annotations.CreationTimestamp;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import tools.jackson.databind.json.JsonMapper;

import java.lang.reflect.Field;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;

class CreatedAtTest {
  private final JsonMapper mapper = JsonMapper.builder().build();

  private Object newInstance(Class<?> type) throws Exception {
    var constructor = type.getDeclaredConstructor();
    constructor.setAccessible(true);
    return constructor.newInstance();
  }

  private Field createdAtField(Class<?> type) throws Exception {
    var field = type.getDeclaredField("createdAt");
    field.setAccessible(true);
    return field;
  }

  @ParameterizedTest
  @ValueSource(classes = {ExpenserBudget.class, ExpenserItem.class, HomeBudgetItem.class, HomeBudgetPeriod.class,
      ShoppingListItem.class, TodoSection.class, TodoTask.class, User.class})
  void createdAtIsAnnotatedWithCreationTimestamp(Class<?> type) throws Exception {
    assertThat(createdAtField(type).isAnnotationPresent(CreationTimestamp.class)).isTrue();
  }

  @ParameterizedTest
  @ValueSource(classes = {ExpenserBudget.class, ExpenserItem.class, HomeBudgetItem.class, HomeBudgetPeriod.class,
      ShoppingListItem.class, TodoSection.class, TodoTask.class, User.class})
  void createdAtColumnIsNotUpdatableAndNotNullable(Class<?> type) throws Exception {
    var column = createdAtField(type).getAnnotation(Column.class);

    assertThat(column).isNotNull();
    assertThat(column.name()).isEqualTo("created_at");
    assertThat(column.updatable()).isFalse();
    assertThat(column.nullable()).isFalse();
  }

  @ParameterizedTest
  @ValueSource(classes = {ExpenserBudget.class, ExpenserItem.class, HomeBudgetItem.class, HomeBudgetPeriod.class,
      ShoppingListItem.class, TodoSection.class, TodoTask.class, User.class})
  void createdAtIsNotSerialized(Class<?> type) throws Exception {
    var entity = newInstance(type);
    createdAtField(type).set(entity, Instant.parse("2020-01-01T10:00:00Z"));

    var json = mapper.writeValueAsString(entity);

    assertThat(json).doesNotContain("createdAt").doesNotContain("created_at");
  }

  @ParameterizedTest
  @ValueSource(classes = {ShoppingListItem.class, TodoSection.class, TodoTask.class, ExpenserItem.class})
  void createdAtIsIgnoredOnDeserialization(Class<?> type) throws Exception {
    var entity = mapper.readValue("{\"id\":1,\"createdAt\":\"2020-01-01T10:00:00Z\"}", type);

    assertThat(createdAtField(type).get(entity)).isNull();
  }
}
