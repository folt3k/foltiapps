package folti.apps.expenser.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

@Getter
@Setter
@Entity
@Table(name = "expenser_budget")
public class ExpenserBudget {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "id")
  private Long id;

  @Column(name = "value")
  private long value;

  @JsonIgnore
  @Column(name = "family_id", nullable = false)
  private Long familyId;
}
