package folti.apps.shoppinglist;

import folti.apps.shoppinglist.entity.ShoppingCategory;
import folti.apps.shoppinglist.entity.ShoppingListItem;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

@Component
public class ShoppingListCategorizer {
  private static final Logger log = LoggerFactory.getLogger(ShoppingListCategorizer.class);
  private static final Pattern FENCED_JSON = Pattern.compile("```(?:json)?\\s*([\\s\\S]*?)```", Pattern.CASE_INSENSITIVE);
  private static final Map<String, ShoppingCategory> CATEGORIES_BY_LABEL = Arrays
    .stream(ShoppingCategory.values())
    .collect(Collectors.toMap((category) -> category.getLabel().toLowerCase(Locale.ROOT), Function.identity()));

  private final RestClient restClient;
  private final ObjectMapper objectMapper;
  private final String apiKey;
  private final String model;

  public ShoppingListCategorizer(
    ObjectMapper objectMapper,
    @Value("${openrouter.base-url}") String baseUrl,
    @Value("${openrouter.api-key:}") String apiKey,
    @Value("${openrouter.model}") String model
  ) {
    this.restClient = RestClient.builder().baseUrl(baseUrl).build();
    this.objectMapper = objectMapper;
    this.apiKey = apiKey;
    this.model = model;
  }

  public Map<Long, ShoppingCategory> categorize(List<ShoppingListItem> items) {
    if (apiKey == null || apiKey.isBlank()) {
      throw error("Brak konfiguracji OPENROUTER_API_KEY na serwerze.");
    }

    var content = extractJson(requestCompletion(items));
    try {
      return toAssignments(objectMapper.readTree(content).path("assignments"), items);
    } catch (JacksonException e) {
      throw error("Nieprawidłowy JSON w odpowiedzi modelu.", e);
    }
  }

  private String requestCompletion(List<ShoppingListItem> items) {
    var userPrompt = objectMapper.writeValueAsString(
      Map.of("items", items.stream().map((item) -> Map.of("id", item.getId(), "name", item.getName())).toList())
    );
    var body = Map.of(
      "model", model,
      "messages", List.of(
        Map.of("role", "system", "content", buildSystemPrompt()),
        Map.of("role", "user", "content", userPrompt)
      ),
      "response_format", Map.of("type", "json_object"),
      "temperature", 0,
      "max_tokens", 4096
    );

    JsonNode response;
    try {
      response = restClient
        .post()
        .uri("/chat/completions")
        .header("Authorization", "Bearer " + apiKey)
        .header("X-Title", "Lista zakupów")
        .contentType(MediaType.APPLICATION_JSON)
        .body(body)
        .retrieve()
        .body(JsonNode.class);
    } catch (RestClientException e) {
      throw error("Błąd połączenia z OpenRouter: " + e.getMessage(), e);
    }

    if (response == null) {
      throw error("Pusta odpowiedź modelu.");
    }
    var errorMessage = response.path("error").path("message").asString("");
    if (!errorMessage.isBlank()) {
      throw error(errorMessage);
    }
    var content = response.path("choices").path(0).path("message").path("content").asString("").trim();
    if (content.isEmpty()) {
      throw error("Pusta odpowiedź modelu.");
    }
    return content;
  }

  private Map<Long, ShoppingCategory> toAssignments(JsonNode assignments, List<ShoppingListItem> items) {
    var itemsById = items.stream().collect(Collectors.toMap(ShoppingListItem::getId, Function.identity()));
    var itemsByName = items
      .stream()
      .collect(Collectors.toMap((item) -> item.getName().toLowerCase(Locale.ROOT), Function.identity(), (first, second) -> first));
    var result = new HashMap<Long, ShoppingCategory>();

    if (!assignments.isArray()) {
      return result;
    }
    for (var assignment : assignments) {
      var item = itemsById.get(assignment.path("id").asLong(-1));
      if (item == null) {
        item = itemsByName.get(assignment.path("name").asString("").toLowerCase(Locale.ROOT));
      }
      if (item == null) {
        continue;
      }
      var label = assignment.path("category").asString("").toLowerCase(Locale.ROOT);
      result.put(item.getId(), CATEGORIES_BY_LABEL.getOrDefault(label, ShoppingCategory.OTHER));
    }
    return result;
  }

  private String buildSystemPrompt() {
    var categories = ShoppingCategory.values();
    var list = IntStream
      .range(0, categories.length)
      .mapToObj((index) -> "%d. %s".formatted(index + 1, categories[index].getLabel()))
      .collect(Collectors.joining("\n"));

    return String.join(
      "\n",
      "Jesteś asystentem, który kategoryzuje produkty z listy zakupów.",
      "Dostępne kategorie (użyj DOKŁADNIE tych nazw):",
      list,
      "",
      "Otrzymasz obiekt JSON z polem \"items\": [{id, name}].",
      "Zwróć JSON w formacie: {\"assignments\": [{\"id\": ..., \"category\": \"...\"}]}.",
      "Każdy produkt musi trafić do jednej z dostępnych kategorii. Jeśli nic nie pasuje, użyj \"Inne\".",
      "Nie dodawaj komentarzy ani markdownu. Zwróć tylko czysty JSON."
    );
  }

  private String extractJson(String text) {
    var fenced = FENCED_JSON.matcher(text);
    if (fenced.find()) {
      return fenced.group(1).trim();
    }
    var first = text.indexOf('{');
    var last = text.lastIndexOf('}');
    return first != -1 && last > first ? text.substring(first, last + 1) : text;
  }

  private ResponseStatusException error(String message) {
    return error(message, null);
  }

  private ResponseStatusException error(String message, Throwable cause) {
    log.error("Kategoryzacja listy zakupów nie powiodła się: {}", message, cause);
    return new ResponseStatusException(HttpStatus.BAD_GATEWAY, message, cause);
  }
}
