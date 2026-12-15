package folti.apps.notes.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import folti.shared.ts.TsType;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.Map;

@TsType
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "note")
public class Note {
  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  @Column(name = "id")
  private Long id;

  @Column(name = "title")
  private String title;

  @JdbcTypeCode(SqlTypes.JSON)
  @Column(name = "content", columnDefinition = "jsonb", nullable = false)
  private Map<String, Object> content;

  @Column(name = "pinned", nullable = false)
  private boolean pinned;

  @Column(name = "position")
  private Integer position;

  @CreationTimestamp
  @Column(name = "created_at", nullable = false, updatable = false)
  private Instant createdAt;

  @UpdateTimestamp
  @Column(name = "updated_at", nullable = false)
  private Instant updatedAt;

  @JsonIgnore
  @Column(name = "family_id", nullable = false)
  private Long familyId;

  @JsonIgnore
  @Column(name = "author_id")
  private Long authorId;
}
