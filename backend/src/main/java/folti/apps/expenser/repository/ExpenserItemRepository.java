package folti.apps.expenser.repository;

import folti.apps.expenser.entity.ExpenserItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ExpenserItemRepository extends JpaRepository<ExpenserItem, Long> {
  List<ExpenserItem> findAllByFamilyIdOrderByCreatedAtAsc(Long familyId);

  Optional<ExpenserItem> findByIdAndFamilyId(Long id, Long familyId);

  void deleteByIdAndFamilyId(Long id, Long familyId);

  void deleteAllByFamilyId(Long familyId);
}
