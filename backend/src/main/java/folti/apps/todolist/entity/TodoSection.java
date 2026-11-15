package folti.apps.todolist.entity;

import folti.apps.shared.ts.TsType;
import jakarta.persistence.*;
import lombok.*;

@TsType
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "todo_section")
public class TodoSection {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "id")
  private Long id;

  @Column(name = "name")
  private String name;
}
