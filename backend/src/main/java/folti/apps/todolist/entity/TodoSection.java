package folti.apps.todolist.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import folti.shared.ts.TsType;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;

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

  @Column(name = "position", nullable = false)
  private int position;

  @JsonIgnore
  @Column(name = "family_id", nullable = false)
  private Long familyId;

  @JsonIgnore
  @CreationTimestamp
  @Column(name = "created_at", nullable = false, updatable = false)
  private Instant createdAt;
}
