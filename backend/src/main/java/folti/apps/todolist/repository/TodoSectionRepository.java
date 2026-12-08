package folti.apps.todolist.repository;

import folti.apps.todolist.entity.TodoSection;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TodoSectionRepository extends JpaRepository<TodoSection, Long> {
  List<TodoSection>
  findAllByFamilyIdOrderByPositionAsc(Long familyId);

  Optional<TodoSection> findByIdAndFamilyId(Long id, Long familyId);

  @Query("select coalesce(max(s.position), -1) from TodoSection s where s.familyId = :familyId")
  int findMaxPosition(@Param("familyId") Long familyId);
}
