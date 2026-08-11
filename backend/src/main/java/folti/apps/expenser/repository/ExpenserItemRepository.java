package folti.apps.expenser.repository;

import folti.apps.expenser.entity.ExpenserItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.lang.NonNull;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ExpenserItemRepository extends JpaRepository<ExpenserItem, Long> {
  @NonNull
  @Query("select e from ExpenserItem e")
  List<ExpenserItem> findAll();
}
