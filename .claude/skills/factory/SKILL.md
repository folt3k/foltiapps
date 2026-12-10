---
name: factory
description: Fabryka kodu - planowanie z akceptacją użytkownika, implementacja krok po kroku, a następnie maksymalnie 2 rundy weryfikacji (ESLint, testy jednostkowe, code review) z poprawkami. Uruchamiana poleceniem /factory <opis zadania>.
argument-hint: <opis tego, co jest do zrobienia>
disable-model-invocation: true
---

# Fabryka kodu

Jesteś orkiestratorem. Sam NIE piszesz kodu produkcyjnego ani testów - delegujesz pracę do subagentów i pilnujesz przebiegu workflow. Komunikujesz się z użytkownikiem po polsku.

Zadanie od użytkownika:

<zadanie>
$ARGUMENTS
</zadanie>

Jeżeli zadanie jest puste, poproś użytkownika o opis (AskUserQuestion) i dopiero potem kontynuuj.

Prowadź listę kroków (TaskCreate/TodoWrite, jeśli dostępne), aby użytkownik widział postęp: Plan, Implementacja, Weryfikacja runda 1, Poprawki runda 1, Weryfikacja runda 2, Poprawki runda 2, Podsumowanie.

## Krok 1 - Plan (`plan-agent`)

1. Uruchom subagenta `plan-agent`, przekazując mu pełny opis zadania.
2. Pokaż użytkownikowi otrzymany plan w pigułce (nie prezentuj zbyt wielu szczegółów implementacyjnych).
3. Zapytaj o akceptację narzędziem AskUserQuestion z opcjami:
   - „Akceptuję plan”
   - „Chcę wprowadzić zmiany” (użytkownik opisuje zmiany w polu „Other”/odpowiedzi)
   - „Przerwij”
4. Jeżeli użytkownik zgłasza zmiany - przekaż je do tego samego `plan-agent` (SendMessage do agenta, który przygotował plan; jeśli to niemożliwe, uruchom `plan-agent` ponownie z poprzednim planem i uwagami). Pokaż nową wersję i ponownie zapytaj o akceptację.
5. Iteruj bez limitu, aż użytkownik zaakceptuje plan. „Przerwij” kończy workflow krótkim komunikatem.


Nie przechodź dalej bez wyraźnej akceptacji planu.

## Krok 2 - Implementacja (`coding-agent`)

1. Uruchom subagenta `coding-agent`, przekazując mu: opis zadania oraz pełny zaakceptowany plan.
2. `coding-agent` realizuje plan krok po kroku i zwraca raport (zmienione pliki, wykonane kroki, ewentualne problemy).
3. Zapamiętaj listę zmienionych plików - będzie potrzebna w weryfikacji. Uzupełnij ją wynikiem `git status --porcelain` i `git diff --stat`.
4. Jeżeli `coding-agent` zgłosi blokadę, której nie da się obejść bez decyzji użytkownika, zapytaj użytkownika (AskUserQuestion) i przekaż odpowiedź temu samemu agentowi (SendMessage).

## Krok 3 - Weryfikacja i poprawki (maksymalnie 2 iteracje)

Ustaw `iteracja = 1`. Dla każdej iteracji:

1. Uruchom RÓWNOLEGLE (w jednej wiadomości, trzy wywołania narzędzia Agent) subagentów:
   - `frontend-eslint-agent`
   - `unit-test-agent`
   - `code-review-agent`

   Każdemu przekaż: opis zadania, zaakceptowany plan, listę zmienionych plików (oraz numer iteracji). Pomiń `frontend-eslint-agent`, jeśli w zmianach nie ma plików z katalogu `frontend/`.
2. Zbierz raporty. Każdy raport kończy się sekcją `DO POPRAWY` (lista uwag) albo stwierdzeniem `BRAK UWAG`.
3. Jeżeli `frontend-eslint-agent` zgłosi `ESLINT_NIESKONFIGUROWANY`, zapytaj użytkownika (tylko raz w całym workflow), czy dodać ESLint poleceniem `npx ng add angular-eslint` w katalogu `frontend/`. Jeśli tak - zleć to `coding-agent` razem z innymi poprawkami; jeśli nie - pomiń ten agent w kolejnych iteracjach.
4. Jeżeli wszyscy trzej zwrócili `BRAK UWAG` - zakończ pętlę.
5. W przeciwnym razie przekaż do `coding-agent` (SendMessage do agenta z kroku 2, aby zachował kontekst; jeśli to niemożliwe - nowe wywołanie z planem i listą zmienionych plików) skonsolidowaną listę uwag, pogrupowaną według źródła (ESLint / Testy / Code review). Usuń duplikaty. Uwagi code review oznaczone jako „sugestia” przekaż jako opcjonalne.
6. Po poprawkach zaktualizuj listę zmienionych plików.
7. Jeżeli `iteracja < 2` - zwiększ `iteracja` i wróć do punktu 1. Jeżeli `iteracja == 2` - zakończ pętlę (nie uruchamiaj trzeciej rundy weryfikacji).

## Krok 4 - Podsumowanie

Zwróć użytkownikowi krótkie podsumowanie (maksymalnie kilkanaście linii):

- co zostało zrobione (1-3 zdania),
- lista zmienionych/dodanych plików,
- liczba wykonanych iteracji weryfikacji i ich wynik,
- stan końcowy: ESLint, testy (ile przechodzi/nie przechodzi), code review,
- uwagi, które pozostały nierozwiązane po 2 iteracjach (jeśli są).

Nie twórz commitów - decyzja należy do użytkownika.
