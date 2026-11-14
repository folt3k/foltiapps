package folti.apps.shoppinglist.repository;

import folti.apps.shoppinglist.entity.ShoppingListItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ShoppingListItemRepository extends JpaRepository<ShoppingListItem, Long> {
  List<ShoppingListItem> findAllByOrderByIdAsc();

  List<ShoppingListItem> findAllByDoneFalseOrderByIdAsc();
}
