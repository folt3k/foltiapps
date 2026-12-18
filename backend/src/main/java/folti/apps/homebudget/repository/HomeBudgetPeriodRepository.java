package folti.apps.homebudget.repository;

import folti.apps.homebudget.entity.HomeBudgetPeriod;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface HomeBudgetPeriodRepository extends JpaRepository<HomeBudgetPeriod, Long> {
  List<HomeBudgetPeriod> findAllByFamilyIdOrderByStartDateAsc(Long familyId);

  boolean existsByFamilyIdAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
    Long familyId,
    LocalDate end,
    LocalDate start
  );

  boolean existsByFamilyIdAndIdNotAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
    Long familyId,
    Long id,
    LocalDate end,
    LocalDate start
  );

  boolean existsByIdAndFamilyId(Long id, Long familyId);

  Optional<HomeBudgetPeriod> findByIdAndFamilyId(Long id, Long familyId);

  Optional<HomeBudgetPeriod> findFirstByFamilyIdOrderByStartDateDesc(Long familyId);
}
