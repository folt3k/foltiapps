package folti.apps.expenser.repository;

import folti.apps.expenser.entity.ExpenserBudget;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ExpenserBudgetRepository extends JpaRepository<ExpenserBudget, Long> {}
