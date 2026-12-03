package folti.apps.homebudget.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import folti.shared.ts.TsType;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.time.LocalDate;

@TsType
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "home_budget_period")
public class HomeBudgetPeriod {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "id")
  private Long id;

  @Column(name = "start_date", nullable = false)
  private LocalDate startDate;

  @Column(name = "end_date", nullable = false)
  private LocalDate endDate;

  @JsonIgnore
  @Column(name = "family_id", nullable = false)
  private Long familyId;

  @JsonIgnore
  @CreationTimestamp
  @Column(name = "created_at", nullable = false, updatable = false)
  private Instant createdAt;
}
