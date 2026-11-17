package folti.apps.homebudget.repository;

import folti.apps.homebudget.entity.HomeBudgetItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface HomeBudgetItemRepository extends JpaRepository<HomeBudgetItem, Long> {
  List<HomeBudgetItem> findAllBySpentOnBetweenOrderByIdAsc(LocalDate from, LocalDate to);
}
