package folti.apps.shoppinglist.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import folti.shared.ts.TsType;
import jakarta.persistence.*;
import lombok.*;

@TsType
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "shopping_list_item")
public class ShoppingListItem {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "id")
  private Long id;

  @Column(name = "name")
  private String name;

  @Column(name = "done")
  private boolean done;

  @Enumerated(EnumType.STRING)
  @Column(name = "category")
  private ShoppingCategory category;

  @JsonIgnore
  @Column(name = "family_id", nullable = false)
  private Long familyId;
}
