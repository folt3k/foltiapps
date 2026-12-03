package folti.apps.expenser.repository;

import folti.apps.expenser.entity.ExpenserBudget;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ExpenserBudgetRepository extends JpaRepository<ExpenserBudget, Long> {
  Optional<ExpenserBudget> findFirstByFamilyIdOrderByCreatedAtAsc(Long familyId);
}
