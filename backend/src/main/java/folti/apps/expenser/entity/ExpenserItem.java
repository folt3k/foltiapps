package folti.apps.expenser.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import folti.shared.ts.TsType;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;

@TsType
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "expenser_item")
public class ExpenserItem {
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

  @JsonIgnore
  @Column(name = "family_id", nullable = false)
  private Long familyId;

  @JsonIgnore
  @CreationTimestamp
  @Column(name = "created_at", nullable = false, updatable = false)
  private Instant createdAt;
}
