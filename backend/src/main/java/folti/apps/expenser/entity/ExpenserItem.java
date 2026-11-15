package folti.apps.expenser.entity;

import folti.apps.shared.ts.TsType;
import jakarta.persistence.*;
import lombok.*;

@TsType
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "expenser_item")
public class  ExpenserItem {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "id")
  private Long id;

  @Column(name = "name")
  private String name;

  @Column(name = "value")
  private long value;

  @Column(name = "done")
  private boolean done;
}
