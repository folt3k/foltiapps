package folti.apps.notes;

public class NotesUtils {
  public static String normalizeTitle(String title) {
    if (title == null) {
      return null;
    }
    var stripped = title.strip();
    return stripped.isEmpty() ? null : stripped;
  }
}
