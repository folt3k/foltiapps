package folti.apps.homebudget.repository;

import folti.apps.homebudget.entity.HomeBudgetItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface HomeBudgetItemRepository extends JpaRepository<HomeBudgetItem, Long> {
  List<HomeBudgetItem> findAllByPeriodIdAndFamilyIdOrderByCreatedAtAsc(Long periodId, Long familyId);

  Optional<HomeBudgetItem> findByIdAndFamilyId(Long id, Long familyId);

  void deleteByIdAndFamilyId(Long id, Long familyId);

  void deleteAllByPeriodIdAndFamilyId(Long periodId, Long familyId);
}
