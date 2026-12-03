package folti.apps.todolist.repository;

import folti.apps.todolist.entity.TodoTask;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface TodoTaskRepository extends JpaRepository<TodoTask, Long> {
  List<TodoTask> findAllByFamilyIdAndDoneFalseOrderByPositionAscIdAsc(Long familyId);

  Optional<TodoTask> findByIdAndFamilyId(Long id, Long familyId);

  void deleteByIdAndFamilyId(Long id, Long familyId);

  List<TodoTask> findAllBySectionIdAndDoneFalseOrderByPositionAscIdAsc(Long sectionId);

  void deleteAllBySectionId(Long sectionId);

  @Query("select coalesce(max(t.position), -1) from TodoTask t where t.sectionId = :sectionId")
  int findMaxPosition(@Param("sectionId") Long sectionId);
}
