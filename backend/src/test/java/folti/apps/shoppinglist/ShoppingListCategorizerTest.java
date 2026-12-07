package folti.apps.shoppinglist;

import com.sun.net.httpserver.HttpServer;
import folti.apps.shoppinglist.entity.ShoppingCategory;
import folti.apps.shoppinglist.entity.ShoppingListItem;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@ExtendWith(OutputCaptureExtension.class)
class ShoppingListCategorizerTest {
  private static final String FAILURE_MESSAGE = "Nie udało się skategoryzować listy.";

  private HttpServer server;
  private final AtomicInteger requests = new AtomicInteger();
  private volatile int responseStatus = 200;
  private volatile String responseBody = "{}";

  @BeforeEach
  void startServer() throws IOException {
    server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
    server.createContext("/chat/completions", (exchange) -> {
      requests.incrementAndGet();
      var bytes = responseBody.getBytes(StandardCharsets.UTF_8);
      exchange.getResponseHeaders().add("Content-Type", "application/json");
      exchange.sendResponseHeaders(responseStatus, bytes.length);
      try (var body = exchange.getResponseBody()) {
        body.write(bytes);
      }
    });
    server.start();
  }

  @AfterEach
  void stopServer() {
    server.stop(0);
  }

  private ShoppingListCategorizer categorizer(String apiKey) {
    return new ShoppingListCategorizer(
      JsonMapper.builder().build(),
      "http://127.0.0.1:" + server.getAddress().getPort(),
      apiKey,
      "test-model"
    );
  }

  private static ShoppingListItem item(Long id, String name) {
    var item = new ShoppingListItem();
    item.setId(id);
    item.setName(name);
    return item;
  }

  private static String completion(String content) {
    return JsonMapper
      .builder()
      .build()
      .writeValueAsString(Map.of("choices", List.of(Map.of("message", Map.of("content", content)))));
  }

  private void respond(int status, String body) {
    responseStatus = status;
    responseBody = body;
  }

  private void assertFailure(ShoppingListCategorizer categorizer) {
    assertThatThrownBy(() -> categorizer.categorize(List.of(item(1L, "Milk"))))
      .isInstanceOfSatisfying(ResponseStatusException.class, (e) -> {
        assertThat(e.getStatusCode()).isEqualTo(HttpStatus.BAD_GATEWAY);
        assertThat(e.getReason()).isEqualTo(FAILURE_MESSAGE);
      });
  }

  @Test
  void mapsAssignmentsByIdAndNameAndFallsBackToOther() {
    respond(
      200,
      completion(
        "```json\n{\"assignments\":[" +
        "{\"id\":1,\"category\":\"Nabiał\"}," +
        "{\"name\":\"bread\",\"category\":\"pieczywo\"}," +
        "{\"id\":3,\"category\":\"Unknown\"}," +
        "{\"id\":99,\"category\":\"Mięso\"}" +
        "]}\n```"
      )
    );

    var result = categorizer("key").categorize(List.of(item(1L, "Milk"), item(2L, "Bread"), item(3L, "Something")));

    assertThat(result).containsExactlyInAnyOrderEntriesOf(
      Map.of(1L, ShoppingCategory.DAIRY, 2L, ShoppingCategory.BREAD, 3L, ShoppingCategory.OTHER)
    );
  }

  @Test
  void extractsJsonSurroundedByText() {
    respond(200, completion("Result: {\"assignments\":[{\"id\":1,\"category\":\"Napoje\"}]} done"));

    assertThat(categorizer("key").categorize(List.of(item(1L, "Woda")))).containsExactly(
      Map.entry(1L, ShoppingCategory.DRINKS)
    );
  }

  @Test
  void returnsEmptyMapWhenAssignmentsAreNotArray() {
    respond(200, completion("{\"assignments\":{}}"));

    assertThat(categorizer("key").categorize(List.of(item(1L, "Milk")))).isEmpty();
  }

  @Test
  void failsWithGenericMessageWhenApiKeyIsMissing(CapturedOutput output) {
    assertFailure(categorizer(" "));

    assertThat(requests.get()).isZero();
    assertThat(output).contains("Brak konfiguracji OPENROUTER_API_KEY na serwerze.");
  }

  @Test
  void hidesModelErrorDetailsAndLogsThem(CapturedOutput output) {
    respond(200, "{\"error\":{\"message\":\"secret provider details\"}}");

    assertFailure(categorizer("key"));

    assertThat(output).contains("secret provider details");
  }

  @Test
  void hidesConnectionErrorDetails(CapturedOutput output) {
    respond(500, "{\"oops\":true}");

    assertFailure(categorizer("key"));

    assertThat(output).contains("Błąd połączenia z OpenRouter");
  }

  @Test
  void failsWithGenericMessageWhenContentIsEmpty(CapturedOutput output) {
    respond(200, completion("   "));

    assertFailure(categorizer("key"));

    assertThat(output).contains("Pusta odpowiedź modelu.");
  }

  @Test
  void failsWithGenericMessageWhenContentIsInvalidJson(CapturedOutput output) {
    respond(200, completion("{not json}"));

    assertFailure(categorizer("key"));

    assertThat(output).contains("Nieprawidłowy JSON w odpowiedzi modelu.");
  }
}
