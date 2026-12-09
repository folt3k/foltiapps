# Wdrożenie foltiapps na VPS (OVH) z HTTPS

Docelowa architektura:

```
Internet ──443/80──> nginx ──┬─ /       → /var/www/foltiapps  (Angular)
                             └─ /api/   → 127.0.0.1:3000      (Spring Boot, usługa systemd)
                                             └─ PostgreSQL 127.0.0.1:5432
```

Założenia: system **Ubuntu 26.04 LTS**, użytkownik administracyjny `ubuntu` (domyślny w obrazach OVH).
W poleceniach `IP_SERWERA` zastąp adresem IPv4 z maila / panelu OVH.

Pliki używane w instrukcji:

| Plik | Opis |
|---|---|
| `deploy/nginx/foltiapps.conf` | konfiguracja nginx (front + proxy `/api`) |
| `deploy/systemd/foltiapps.service` | usługa systemd backendu |
| `deploy/foltiapps.env.example` | wzór zmiennych środowiskowych (hasła, klucze) |
| `deploy/deploy.sh` | build lokalnie + wysyłka na serwer + restart |
| `deploy/backup-db.sh` | codzienny backup bazy |
| `backend/src/main/resources/application-prod.properties` | profil `prod` Springa |

---

## 1. DNS w panelu OVH

1. Panel OVH → **Web Cloud → Nazwy domen → foltiapps.pl → Strefa DNS**.
2. Ustaw / zmodyfikuj rekordy (usuń stare rekordy A wskazujące na parking OVH):

   | Subdomena | Typ | Wartość |
   |---|---|---|
   | *(puste)* | A | `IP_SERWERA` |
   | `www` | A | `IP_SERWERA` |

   Jeśli VPS ma IPv6 – dodaj analogiczne rekordy **AAAA**. Jeśli nie chcesz IPv6, usuń istniejące rekordy AAAA domeny (inaczej Let's Encrypt może nie przejść weryfikacji).
3. Sprawdź lokalnie (propagacja zwykle 5–60 min):

   ```bash
   dig +short foltiapps.pl
   dig +short www.foltiapps.pl
   ```

   Oba muszą zwracać `IP_SERWERA` **zanim** przejdziesz do kroku 8 (HTTPS).

## 2. Pierwsze logowanie i zabezpieczenie serwera

Lokalnie (jeśli nie masz klucza SSH: `ssh-keygen -t ed25519`):

```bash
ssh-copy-id ubuntu@IP_SERWERA
ssh ubuntu@IP_SERWERA
```

Na serwerze:

```bash
sudo apt update && sudo apt full-upgrade -y
sudo apt install -y ufw unattended-upgrades rsync curl
sudo timedatectl set-timezone Europe/Warsaw
```

Wyłącz logowanie hasłem i na roota (upewnij się najpierw, że logowanie kluczem działa!):

```bash
sudo tee /etc/ssh/sshd_config.d/99-hardening.conf > /dev/null <<'EOF'
PasswordAuthentication no
PermitRootLogin no
EOF
sudo systemctl restart ssh
```

Firewall:

```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo ufw status
```

Automatyczne aktualizacje bezpieczeństwa:

```bash
sudo dpkg-reconfigure -plow unattended-upgrades
```

Swap 2 GB (zabezpieczenie przed brakiem RAM-u przy aktualizacjach):

```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

Ustaw nazwę hosta (opcjonalnie): `sudo hostnamectl set-hostname foltiapps`.

## 3. Java 25 (OpenJDK z repozytorium Ubuntu)

Ubuntu 26.04 ma OpenJDK 25 w oficjalnych repozytoriach – nie trzeba dodawać zewnętrznych źródeł:

```bash
sudo apt install -y openjdk-25-jre-headless
java -version
```

`java -version` powinno pokazać `25.x`. Ścieżka `/usr/bin/java` jest używana w usłudze systemd.

## 4. PostgreSQL

```bash
sudo apt install -y postgresql
```

Wygeneruj silne hasło i zapisz je (przyda się w kroku 5):

```bash
openssl rand -base64 24
```

Utwórz użytkownika i bazę (wklej wygenerowane hasło):

```bash
sudo -u postgres psql <<'EOF'
CREATE USER foltiapps WITH PASSWORD 'TU_WKLEJ_HASLO';
CREATE DATABASE foltiapps OWNER foltiapps;
EOF
```

Ubuntu 26.04 instaluje PostgreSQL 18. PostgreSQL domyślnie nasłuchuje tylko na `localhost` – nie zmieniaj tego. Port 5432 jest dodatkowo zablokowany przez ufw.

Tabele utworzy sam Hibernate (`ddl-auto=update`) przy pierwszym starcie backendu.

### (Opcjonalnie) przeniesienie danych z lokalnej bazy

Lokalnie:

```bash
pg_dump -Fc -U postgres -h localhost foltiapps > foltiapps.dump
scp foltiapps.dump ubuntu@IP_SERWERA:/tmp/
```

Na serwerze (przed pierwszym startem backendu):

```bash
sudo -u postgres pg_restore --no-owner --role=foltiapps -d foltiapps /tmp/foltiapps.dump
rm /tmp/foltiapps.dump
```

## 5. Użytkownik systemowy, katalogi i sekrety

```bash
sudo useradd --system --no-create-home --shell /usr/sbin/nologin foltiapps

sudo mkdir -p /opt/foltiapps /var/www/foltiapps /etc/foltiapps
sudo chown ubuntu:ubuntu /opt/foltiapps /var/www/foltiapps
```

Katalogi `/opt/foltiapps` i `/var/www/foltiapps` należą do `ubuntu`, żeby skrypt deploy mógł do nich wgrywać pliki bez `sudo`. Usługa `foltiapps` tylko je czyta.

Plik ze zmiennymi środowiskowymi (zawartość jak w `deploy/foltiapps.env.example`):

```bash
sudo tee /etc/foltiapps/foltiapps.env > /dev/null <<'EOF'
SPRING_PROFILES_ACTIVE=prod
DB_USERNAME=foltiapps
DB_PASSWORD=TU_WKLEJ_HASLO
OPENROUTER_API_KEY=TU_WKLEJ_KLUCZ_OPENROUTER
GOOGLE_CLIENT_ID=TU_WKLEJ_CLIENT_ID.apps.googleusercontent.com
APP_JWT_SECRET=TU_WKLEJ_WYNIK_OPENSSL_RAND
EOF
sudo chown root:foltiapps /etc/foltiapps/foltiapps.env
sudo chmod 640 /etc/foltiapps/foltiapps.env
```

| Zmienna | Opis |
|---|---|
| `GOOGLE_CLIENT_ID` | Client ID klienta OAuth z Google Cloud Console (sekcja 14.1). Ta sama wartość musi być w `frontend/src/environments/environment.ts`. |
| `APP_JWT_SECRET` | Sekret podpisu access tokenów (HS256) w Base64, min. 32 bajty po zdekodowaniu. Wygeneruj: `openssl rand -base64 48`. Brak lub za krótki sekret blokuje start aplikacji. |

W profilu `prod` zmienne `GOOGLE_CLIENT_ID` i `APP_JWT_SECRET` nie mają wartości domyślnych. Przy starcie są walidowane (Client ID w formacie `....apps.googleusercontent.com`, sekret Base64 min. 32 bajty) – brakująca lub niepoprawna wartość blokuje start aplikacji.

Dozwolone originy (`app.cors.allowed-origins` – CORS) oraz przełącznik rejestracji (`app.auth.registration-enabled`) są wpisane na stałe w `backend/src/main/resources/application-prod.properties`.

## 6. Usługa systemd backendu

Lokalnie (z katalogu repo) wyślij pliki konfiguracyjne:

```bash
scp deploy/systemd/foltiapps.service deploy/nginx/foltiapps.conf deploy/backup-db.sh ubuntu@IP_SERWERA:/tmp/
```

Na serwerze:

```bash
sudo mv /tmp/foltiapps.service /etc/systemd/system/foltiapps.service
sudo systemctl daemon-reload
sudo systemctl enable foltiapps
```

Usługę uruchomi dopiero pierwszy deploy (krok 9), gdy na serwerze pojawi się `app.jar`.

Przydatne polecenia:

```bash
sudo systemctl status foltiapps
sudo journalctl -u foltiapps -f
sudo systemctl restart foltiapps
```

### Logi

Pełny log (konsola) trafia do journald, a same błędy (`ERROR`) dodatkowo do pliku `/var/log/foltiapps/error.log` (rotacja dzienna, 30 dni). Katalog tworzy systemd (`LogsDirectory=foltiapps`).

```bash
sudo journalctl -u foltiapps -f
sudo tail -n 200 /var/log/foltiapps/error.log
sudo tail -f /var/log/foltiapps/error.log
```

## 7. nginx

```bash
sudo apt install -y nginx
sudo mv /tmp/foltiapps.conf /etc/nginx/sites-available/foltiapps.conf
sudo ln -s /etc/nginx/sites-available/foltiapps.conf /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

W tym momencie `http://foltiapps.pl` powinno odpowiadać (404/pusta strona, dopóki nie wgrasz frontu – to normalne).

## 8. HTTPS – Let's Encrypt (certbot)

Wymaga poprawnego DNS z kroku 1.

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d foltiapps.pl -d www.foltiapps.pl --redirect -m TWOJ_EMAIL --agree-tos --no-eff-email
```

Jeśli `apt` nie znajdzie pakietu `python3-certbot-nginx`, zainstaluj certbota przez snap (oficjalnie zalecana metoda):

```bash
sudo snap install --classic certbot
sudo ln -s /snap/bin/certbot /usr/bin/certbot
```

Certbot:
- pobierze certyfikat,
- dopisze do `/etc/nginx/sites-available/foltiapps.conf` blok `listen 443 ssl` i ścieżki do certyfikatów,
- doda przekierowanie HTTP → HTTPS (`--redirect`),
- zainstaluje timer automatycznego odnawiania (certyfikat ważny 90 dni, odnawiany ~30 dni przed końcem).

Sprawdź odnawianie:

```bash
sudo certbot renew --dry-run
systemctl list-timers | grep certbot
```

> Uwaga: certbot modyfikuje plik na serwerze. Jeśli kiedyś zmienisz `deploy/nginx/foltiapps.conf` w repo, nie nadpisuj nim pliku na serwerze w całości – przenieś tylko zmienione fragmenty, albo po nadpisaniu uruchom ponownie `sudo certbot --nginx -d foltiapps.pl -d www.foltiapps.pl --redirect` (wybierz „reinstall”).

## 9. Pierwszy deploy

Wymagania lokalne: Java 25, Node.js + npm, `rsync`, `ssh`.

Skrypt `deploy/deploy.sh` (uruchamiany **lokalnie**, z katalogu repo):
1. buduje backend (`backend/mvnw package`) i frontend (`npm ci && npm run build`),
2. wysyła `frontend/dist/frontend/browser/` do `/var/www/foltiapps/` oraz JAR do `/opt/foltiapps/app.jar`,
3. restartuje usługę `foltiapps` i sprawdza, czy działa.

Restart wymaga `sudo` bez hasła. W obrazach Ubuntu od OVH użytkownik `ubuntu` zwykle ma już `NOPASSWD`. Jeśli nie – na serwerze:

```bash
echo 'ubuntu ALL=(root) NOPASSWD: /usr/bin/systemctl restart foltiapps' | sudo tee /etc/sudoers.d/foltiapps
sudo chmod 440 /etc/sudoers.d/foltiapps
```

Uruchom lokalnie:

```bash
DEPLOY_HOST=ubuntu@foltiapps.pl ./deploy/deploy.sh
```

Wygodnie jest dodać wpis do `~/.ssh/config`:

```
Host foltiapps
    HostName foltiapps.pl
    User ubuntu
```

i wtedy: `DEPLOY_HOST=foltiapps ./deploy/deploy.sh`.

## 10. Weryfikacja

```bash
curl -I http://foltiapps.pl                       # 301 → https://foltiapps.pl/
curl -I https://foltiapps.pl                      # 200
curl -i https://foltiapps.pl/api/todo-list/board  # 401 + JSON {"status":401,"message":"Wymagane zalogowanie."}
curl -i -X POST https://foltiapps.pl/api/auth/refresh  # 401 (brak cookie)
curl -I https://foltiapps.pl/home-budget          # 200 (fallback SPA na index.html)
```

Na serwerze:

```bash
sudo ss -ltnp | grep -E ':80|:443|:3000|:5432'
```

Porty 3000 i 5432 muszą nasłuchiwać tylko na `127.0.0.1`.

Test restartu serwera: `sudo reboot`, po minucie `https://foltiapps.pl` powinno działać bez ręcznej ingerencji.

Na koniec sprawdź certyfikat: https://www.ssllabs.com/ssltest/analyze.html?d=foltiapps.pl

## 11. Backup bazy danych

Na serwerze:

```bash
sudo mv /tmp/backup-db.sh /usr/local/bin/foltiapps-backup-db
sudo chmod 755 /usr/local/bin/foltiapps-backup-db
sudo mkdir -p /var/backups/foltiapps
sudo chown postgres:postgres /var/backups/foltiapps
sudo chmod 700 /var/backups/foltiapps

sudo -u postgres /usr/local/bin/foltiapps-backup-db
ls -la /var/backups/foltiapps
```

Codziennie o 3:30 (skrypt sam usuwa kopie starsze niż 14 dni):

```bash
echo '30 3 * * * postgres /usr/local/bin/foltiapps-backup-db' | sudo tee /etc/cron.d/foltiapps-backup
```

Kopia na lokalny komputer (warto co jakiś czas – backup na tym samym serwerze nie chroni przed jego utratą):

```bash
ssh ubuntu@foltiapps.pl 'sudo sh -c "cat \$(ls -t /var/backups/foltiapps/*.dump | head -1)"' > foltiapps-$(date +%F).dump
```

Przywracanie (na serwerze):

```bash
sudo systemctl stop foltiapps
sudo -u postgres pg_restore --clean --if-exists --no-owner --role=foltiapps -d foltiapps /var/backups/foltiapps/PLIK.dump
sudo systemctl start foltiapps
```

## 12. Aktualizacja aplikacji

Po zmianach w kodzie wystarczy lokalnie:

```bash
DEPLOY_HOST=ubuntu@foltiapps.pl ./deploy/deploy.sh
```

Aplikacja nie używa service workera – `index.html` jest serwowany z `Cache-Control: no-cache`, a pliki JS/CSS mają hash w nazwie, więc po deployu każde wejście na stronę ładuje najnowszą wersję. Plik `ngsw-worker.js` to jedynie worker sprzątający, który wyrejestrowuje dawny service worker u użytkowników – nie usuwaj go ani reguły `no-cache` dla niego w nginx.

### Migracje bazy (Flyway)

Schemat bazy jest zarządzany przez Flyway – migracje znajdują się w `backend/src/main/resources/db/migration`, a Hibernate jedynie waliduje schemat (`ddl-auto=validate`).

Przed deployem pierwszej wersji z Flyway (dodanie rodzin i użytkowników) zrób backup:

```bash
sudo -u postgres /usr/local/bin/foltiapps-backup-db
```

Przy pierwszym uruchomieniu Flyway oznaczy istniejącą bazę jako baseline `V1` i wykona `V2` (tabele `family` i `app_user`, kolumna `family_id` we wszystkich tabelach modułów), a kolejne migracje usuną kolumnę `family.name` i zmienią nazwę `app_user` na `users`. Na pustej bazie wykonają się wszystkie migracje od `V1`.

Każdą kolejną zmianę schematu wprowadzaj wyłącznie nową migracją `V<n>__opis.sql` – nigdy nie edytuj migracji już wdrożonych.

Aktualizacja systemu (co jakiś czas):

```bash
sudo apt update && sudo apt full-upgrade -y && sudo reboot
```

## 13. Rozwiązywanie problemów

| Objaw | Przyczyna / co zrobić |
|---|---|
| `502 Bad Gateway` na `/api/...` | Backend nie działa: `sudo journalctl -u foltiapps -n 100`. Najczęściej złe hasło do bazy w `/etc/foltiapps/foltiapps.env`. |
| Backend restartuje się w pętli, `OutOfMemoryError` | Zwiększ `-Xmx` w `/etc/systemd/system/foltiapps.service`, potem `sudo systemctl daemon-reload && sudo systemctl restart foltiapps`. |
| Certbot: `Timeout during connect` / `unauthorized` | DNS nie wskazuje jeszcze na serwer (sprawdź `dig`), istnieje stary rekord AAAA albo port 80 jest zablokowany (`sudo ufw status`). |
| Stara wersja frontu po deployu | Sprawdź nagłówek `Cache-Control: no-cache` dla `index.html` (DevTools → Network). U użytkowników z dawnym service workerem stara wersja zniknie po pierwszym wejściu (automatyczne przeładowanie). |
| Odświeżenie podstrony daje 404 | Brak `try_files ... /index.html` w configu nginx – porównaj z `deploy/nginx/foltiapps.conf`. |
| Kategoryzacja listy zakupów nie działa | Brak/zły `OPENROUTER_API_KEY` w `/etc/foltiapps/foltiapps.env`. |

## 14. Uwierzytelnianie (Google + JWT)

Logowanie odbywa się wyłącznie przez **Sign In With Google**. Backend weryfikuje ID token Google, a następnie wydaje własne tokeny:

- **access token** – JWT HS256 (`typ: at+jwt`), ważny 15 minut, trzymany tylko w pamięci przeglądarki i wysyłany w nagłówku `Authorization: Bearer`,
- **refresh token** – losowy, 30 dni z przedłużaniem przy każdym użyciu (maks. 90 dni od zalogowania), w cookie `refresh_token` (`HttpOnly; Secure; SameSite=Strict; Path=/api/auth`). W bazie (`refresh_token`) zapisywany jest tylko hash SHA-256. Każde odświeżenie rotuje token; ponowne użycie zużytego tokenu unieważnia całą sesję.

Wszystkie endpointy poza `POST /api/auth/google`, `/api/auth/refresh` i `/api/auth/logout` wymagają access tokenu, a dane są filtrowane po rodzinie (`family_id`) z tokenu.

### 14.1. Google Cloud Console

1. https://console.cloud.google.com → utwórz projekt (np. `foltiapps`).
2. **Google Auth Platform → Branding** (dawniej *OAuth consent screen*):
   - typ odbiorców: **External**,
   - nazwa aplikacji: `smartfamily`, e-mail wsparcia i e-mail kontaktowy dewelopera,
   - domena aplikacji / autoryzowana domena: `foltiapps.pl`.
3. **Data access** (zakresy): `openid`, `email`, `profile` (zakresy podstawowe, nie wymagają weryfikacji Google).
4. **Audience**: w trybie *Testing* dodaj konta Google członków rodziny jako **Test users** – albo opublikuj aplikację (**Publish app**). Przy samych zakresach podstawowych publikacja nie wymaga weryfikacji.
5. **Clients → Create client** (dawniej *Credentials → Create credentials → OAuth client ID*):
   - typ: **Web application**,
   - **Authorized JavaScript origins**:
     - `https://foltiapps.pl`
     - `https://www.foltiapps.pl`
     - `http://localhost`
     - `http://localhost:4200`
   - **Authorized redirect URIs**: zostaw puste (logowanie działa w trybie popup).
6. Skopiuj **Client ID** (`....apps.googleusercontent.com`) i wpisz go w:
   - `frontend/src/environments/environment.ts` (`googleClientId`),
   - `frontend/src/environments/environment.development.ts` (`googleClientId`),
   - `/etc/foltiapps/foltiapps.env` (`GOOGLE_CLIENT_ID`).

Client ID nie jest sekretem – może być w repozytorium. Client secret nie jest potrzebny.

Lokalnie backend czyta `GOOGLE_CLIENT_ID` ze zmiennej środowiskowej (domyślnie placeholder), a frontend przez `ng serve` korzysta z proxy (`frontend/proxy.conf.json`: `/api` → `http://localhost:3000`), więc cookie refresh tokenu działa jak na produkcji (same-origin). Przeglądarki traktują `http://localhost` jako bezpieczny kontekst, więc cookie `Secure` działa lokalnie; w razie problemów ustaw `AUTH_COOKIE_SECURE=false` tylko dla backendu deweloperskiego.

### 14.2. Sekret JWT

```bash
openssl rand -base64 48
```

Wynik wpisz jako `APP_JWT_SECRET` w `/etc/foltiapps/foltiapps.env` (plik `root:foltiapps`, `chmod 640`). Zmiana sekretu natychmiast unieważnia wszystkie access tokeny – użytkownicy dostaną nowy przy najbliższym odświeżeniu (refresh tokeny w bazie pozostają ważne).

### 14.3. Rejestracja nowych kont (przełącznik)

Przełącznik `app.auth.registration-enabled` w `backend/src/main/resources/application-prod.properties`.

`false` (domyślnie) – logowanie kontem Google, którego nie ma w tabeli `users`, kończy się błędem `403` z komunikatem „Rejestracja nowych kont jest obecnie wyłączona.”; nic nie jest zapisywane w bazie.

`true` – nieznane konto Google tworzy nową rodzinę i nowego użytkownika.

Zmiana wymaga commita i ponownego wdrożenia (`./deploy/deploy.sh`).

### 14.4. Migracja istniejących danych

Migracja `V7__auth.sql` dodaje kolumnę `users.google_sub` i tabelę `refresh_token`. Istniejące dane mają już `family_id = 1`.

1. Backup: `sudo -u postgres /usr/local/bin/foltiapps-backup-db`.
2. Po deployu (Flyway wykona `V7`) sprawdź, czy e-mail właściciela odpowiada jego kontu Google:

   ```bash
   sudo -u postgres psql -d foltiapps -c "select id, name, email, family_id, google_sub from users;"
   sudo -u postgres psql -d foltiapps -c "update users set email = 'konto@gmail.com' where id = 1;"
   ```

   Pierwsze logowanie kontem Google z tym (zweryfikowanym) adresem e-mail powiąże użytkownika (`google_sub`).
3. Dodanie członka rodziny (przy wyłączonej rejestracji):

   ```bash
   sudo -u postgres psql -d foltiapps -c "insert into users (name, email, family_id, created_at) values ('Imię', 'osoba@gmail.com', 1, now());"
   ```

   Jego pierwsze logowanie powiąże konto Google. W trybie *Testing* (14.1 pkt 4) dodaj go też jako test usera.

### 14.5. Kolejność wdrożenia

1. Backup bazy (14.4 pkt 1).
2. Uzupełnij `/etc/foltiapps/foltiapps.env` (`GOOGLE_CLIENT_ID`, `APP_JWT_SECRET`) i `googleClientId` w `environment.ts`.
3. Zaktualizuj nginx o blok `location /api/auth/` i `limit_req_zone` z `deploy/nginx/foltiapps.conf` (przenieś tylko te fragmenty – patrz uwaga o certbocie w sekcji 8). **Jednocześnie usuń Basic Auth** (`auth_basic` / `auth_basic_user_file`), jeśli był włączony – używa tego samego nagłówka `Authorization` co access token i blokowałby logowanie. `sudo nginx -t && sudo systemctl reload nginx`.
4. `DEPLOY_HOST=ubuntu@foltiapps.pl ./deploy/deploy.sh`.
5. Test logowania kontem właściciela → widoczne dotychczasowe dane.
6. Test obcego konta Google (spoza `users`) → komunikat „Rejestracja nowych kont jest obecnie wyłączona.”.
7. Test wylogowania → przekierowanie na `/logowanie`; odświeżenie strony nie przywraca sesji.
8. Weryfikacja z sekcji 10 (`/api/...` bez tokenu → `401`).

### 14.6. Sytuacje awaryjne

Unieważnienie wszystkich sesji (np. podejrzenie wycieku):

```bash
sudo -u postgres psql -d foltiapps -c "update refresh_token set revoked_at = now() where revoked_at is null;"
```

oraz rotacja sekretu JWT (14.2) i restart – unieważnia też wydane access tokeny.

Zablokowanie konkretnego użytkownika:

```bash
sudo -u postgres psql -d foltiapps -c "update refresh_token set revoked_at = now() where user_id = ID and revoked_at is null;"
sudo -u postgres psql -d foltiapps -c "update users set google_sub = null, email = concat('zablokowany-', id, '@invalid') where id = ID;"
```

Jego access token wygaśnie najpóźniej po 15 minutach (natychmiast – po rotacji sekretu).

Ponowne użycie zużytego refresh tokenu jest logowane (`WARN ... ponowne użycie refresh tokenu`): `sudo journalctl -u foltiapps | grep "refresh tokenu"`.

### 14.7. Rozwiązywanie problemów

| Objaw | Przyczyna / co zrobić |
|---|---|
| Popup Google: `origin_mismatch` / `The given origin is not allowed` | Brak adresu strony w *Authorized JavaScript origins* (14.1 pkt 5). Zmiana w konsoli Google może zacząć działać po kilku minutach. |
| Przycisk Google się nie pojawia | Zły `googleClientId` we froncie, blokada skryptu `accounts.google.com` (rozszerzenia) lub konto spoza test users w trybie *Testing*. |
| Logowanie: „Nieprawidłowy token Google.” | `GOOGLE_CLIENT_ID` na backendzie różni się od `googleClientId` we froncie albo zegar serwera jest rozjechany (`timedatectl`). |
| Po odświeżeniu strony trzeba logować się ponownie (`401` na `/api/auth/refresh`) | Strona otwarta przez HTTP (cookie `Secure` nie jest wysyłane), żądanie nie trafia pod `/api/auth` (ścieżka cookie) albo sesja wygasła / została unieważniona. |
| `429` na `/api/auth/...` | Limit nginx (10 żądań/min na IP, burst 10). |
| Aplikacja nie startuje: `Failed to bind properties under 'app.auth'` / `'app.cors'` | Brak lub za krótki `APP_JWT_SECRET` (min. 32 bajty po dekodowaniu Base64), brak lub niepoprawny `GOOGLE_CLIENT_ID` (musi kończyć się na `.apps.googleusercontent.com`) w `/etc/foltiapps/foltiapps.env`. Szczegóły: `sudo journalctl -u foltiapps -n 100`. |
