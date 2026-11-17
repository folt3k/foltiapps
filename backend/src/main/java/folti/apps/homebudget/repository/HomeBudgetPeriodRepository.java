package folti.apps.homebudget.repository;

import folti.apps.homebudget.entity.HomeBudgetPeriod;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface HomeBudgetPeriodRepository extends JpaRepository<HomeBudgetPeriod, Long> {
  List<HomeBudgetPeriod> findAllByOrderByStartDateAsc();

  boolean existsByStartDateLessThanEqualAndEndDateGreaterThanEqual(LocalDate end, LocalDate start);
}
