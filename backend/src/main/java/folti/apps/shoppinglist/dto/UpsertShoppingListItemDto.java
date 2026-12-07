package folti.apps.shoppinglist.dto;

import folti.shared.ts.TsType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.Locale;
import java.util.regex.Pattern;

@TsType
public record UpsertShoppingListItemDto(@NotBlank @Size(max = 255) String name) {
  private static final Pattern UNIT_SUFFIX = Pattern.compile("^(.*?)\\s+(\\d+)\\s*(kg|dag|g|ml|l)$", Pattern.CASE_INSENSITIVE);
  private static final Pattern NUMBER_SUFFIX = Pattern.compile("^(.*?)\\s+(\\d+)$");

  public UpsertShoppingListItemDto {
    name = name == null ? null : normalize(name.strip());
  }

  private String normalize(String name) {
    var unitMatch = UNIT_SUFFIX.matcher(name);
    if (unitMatch.matches()) {
      return "%s (%s%s)".formatted(unitMatch.group(1).stripTrailing(), unitMatch.group(2), unitMatch.group(3).toLowerCase(Locale.ROOT));
    }

    var numberMatch = NUMBER_SUFFIX.matcher(name);
    if (!numberMatch.matches()) {
      return name;
    }

    var number = numberMatch.group(2);
    var suffix = number.length() <= 2 ? "(%s szt.)".formatted(number) : "(%sg)".formatted(number);
    return "%s %s".formatted(numberMatch.group(1).stripTrailing(), suffix);
  }
}
