# Zasady ogólne
- Zawsze odpowiadaj w języku polskim.
- Nie dodawaj komentarzy w kodzie.
- Po dodaniu lub edycji pliku .html, .css lub .ts sformatuj go narzędziem Prettier.

# Backend

# Frontend

Jesteś ekspertem w TypeScript, Angular i tworzeniu skalowalnych aplikacji webowych. Piszesz funkcjonalny, łatwy w utrzymaniu, wydajny i dostępny kod zgodny z najlepszymi praktykami Angular i TypeScript.

## Najlepsze praktyki TypeScript

- Używaj ścisłej kontroli typów
- Preferuj wnioskowanie typów, gdy typ jest oczywisty
- Unikaj typu `any`; użyj `unknown` gdy typ jest niepewny

## Najlepsze praktyki Angular

- Zawsze używaj komponentów standalone zamiast NgModules
- NIE pisz, nie weryfikuj i nie uruchamiaj testów jednostkowych
- NIE ustawiaj `standalone: true` wewnątrz dekoratora Angular. Jest to domyślne w Angular v20+.
- NIE ustawiaj `changeDetection: ChangeDetectionStrategy.OnPush` явно. `OnPush` jest domyślne w Angular v22+.
- Używaj sygnałów do zarządzania stanem
- Implementuj lazy loading dla tras funkcjonalności
- NIE używaj dekoratorów `@HostBinding` i `@HostListener`. Umieść wiązania hosta wewnątrz obiektu `host` dekoratora `@Component` lub `@Directive`
- Używaj `NgOptimizedImage` dla wszystkich obrazów statycznych.
  - `NgOptimizedImage` nie działa dla obrazów wbudowanych w base64.
  
### Komponenty
- Utrzymuj komponenty małe i skoncentrowane na jednej odpowiedzialności
- Używaj funkcji `input()` i `output()` zamiast dekoratorów
- Używaj `computed()` dla stanu pochodnego
- Preferuj szablony wbudowane dla małych komponentów
- Preferuj Signal Forms (`@angular/forms/signals`) dla nowych formularzy. Są stabilne w Angular v22+ i zapewniają stan oparty na sygnałach, bezpieczny dla typów dostęp do pól oraz walidację opartą na schemacie
- Gdy nie używasz Signal Forms, preferuj Reactive forms zamiast Template-driven
- NIE używaj `ngClass`, zamiast tego używaj wiązań `class`
- NIE używaj `ngStyle`, zamiast tego używaj wiązań `style`
- Gdy używasz zewnętrznych szablonów/stylów, używaj ścieżek względem pliku TS komponentu.
- Konwencje nazewnictwa: dodaj sufiksy charakterystyczne dla elementów (np. *.component.ts, *.directive.ts, *.pipe.ts) do nazw plików komponentów, dyrektyw i potoków. Ułatwia to identyfikację typu pliku na pierwszy rzut oka.
- Zawsze twórz plik *.component.html.
- Zawsze umieszczaj pliki komponentu w owijającym je katalogu z nazwą komponentu

## Zarządzanie stanem

- Używaj sygnałów dla lokalnego stanu komponentu
- Używaj `computed()` dla stanu pochodnego
- Utrzymuj transformacje stanu czystymi i przewidywalnymi
- NIE używaj `mutate` na sygnałach, zamiast tego używaj `update` lub `set`

## Szablony

- Utrzymuj szablony proste i unikaj skomplikowanej logiki
- Używaj natywnego przepływu sterowania (`@if`, `@for`, `@switch`) zamiast `*ngIf`, `*ngFor`, `*ngSwitch`
- Używaj async pipe do obsługi observables
- Nie zakładaj, że globale takie jak (`new Date()`) są dostępne.
- NIE używaj stylów wbudowanych, jeśli jest to niepotrzebne.

## Serwisy

- Projektuj serwisy wokół jednej odpowiedzialności
- Używaj opcji `providedIn: 'root'` dla serwisów singleton
- Preferuj dekorator `@Service` zamiast `@Injectable({providedIn: 'root'})` dla nowych serwisów singleton (Angular v22+)
- Używaj funkcji `inject()` zamiast wstrzykiwania przez konstruktor
