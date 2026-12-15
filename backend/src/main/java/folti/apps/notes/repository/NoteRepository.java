package folti.apps.notes.repository;

import folti.apps.notes.entity.Note;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface NoteRepository extends JpaRepository<Note, Long> {
  List<Note> findAllByFamilyIdAndPinnedTrueOrderByPositionAsc(Long familyId);

  List<Note> findAllByFamilyIdAndPinnedFalseOrderByCreatedAtDesc(Long familyId);

  Optional<Note> findByIdAndFamilyId(Long id, Long familyId);
}
