package folti.apps.shoppinglist.repository;

import folti.apps.shoppinglist.entity.ShoppingListItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ShoppingListItemRepository extends JpaRepository<ShoppingListItem, Long> {
  List<ShoppingListItem> findAllByFamilyIdOrderByCreatedAtAsc(Long familyId);

  List<ShoppingListItem> findAllByFamilyIdAndDoneFalseOrderByCreatedAtAsc(Long familyId);

  Optional<ShoppingListItem> findByIdAndFamilyId(Long id, Long familyId);

  void deleteByIdAndFamilyId(Long id, Long familyId);

  void deleteAllByFamilyId(Long familyId);
}
