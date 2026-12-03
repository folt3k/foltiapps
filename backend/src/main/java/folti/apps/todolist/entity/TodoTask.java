package folti.apps.todolist.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import folti.shared.ts.TsType;
import jakarta.persistence.*;
import lombok.*;

@TsType
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "todo_task")
public class TodoTask {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "id")
  private Long id;

  @Column(name = "name")
  private String name;

  @Column(name = "done")
  private boolean done;

  @Column(name = "position")
  private int position;

  @Column(name = "section_id", nullable = false)
  private Long sectionId;

  @JsonIgnore
  @Column(name = "family_id", nullable = false)
  private Long familyId;
}
