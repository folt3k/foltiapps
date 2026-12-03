package folti.apps.todolist.repository;

import folti.apps.todolist.entity.TodoSection;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TodoSectionRepository extends JpaRepository<TodoSection, Long> {
  List<TodoSection> findAllByFamilyIdOrderByCreatedAtAsc(Long familyId);

  Optional<TodoSection> findByIdAndFamilyId(Long id, Long familyId);
}
