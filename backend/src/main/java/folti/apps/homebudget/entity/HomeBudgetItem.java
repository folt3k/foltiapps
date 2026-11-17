package folti.apps.homebudget.entity;

import folti.apps.shared.ts.TsType;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;

@TsType
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "home_budget_item")
public class HomeBudgetItem {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "id")
  private Long id;

  @Column(name = "name", nullable = false)
  private String name;

  @Column(name = "amount", precision = 12, scale = 2, nullable = false)
  private BigDecimal amount;

  @Enumerated(EnumType.STRING)
  @Column(name = "category", nullable = false)
  private HomeBudgetCategory category;

  @Column(name = "spent_on", nullable = false)
  private LocalDate spentOn;

  @Column(name = "period_id", nullable = false)
  private Long periodId;
}
