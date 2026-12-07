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
EOF
sudo chown root:foltiapps /etc/foltiapps/foltiapps.env
sudo chmod 640 /etc/foltiapps/foltiapps.env
```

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
curl https://foltiapps.pl/api/todo-list/board     # JSON z backendu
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

## 14. Uwaga: brak logowania

Aplikacja nie ma uwierzytelniania – każdy, kto zna adres `https://foltiapps.pl`, może odczytać i zmienić dane, a także wywoływać endpointy korzystające z płatnego klucza OpenRouter.

Najszybsze zabezpieczenie bez zmian w kodzie – Basic Auth w nginx:

```bash
sudo apt install -y apache2-utils
sudo htpasswd -c /etc/nginx/.htpasswd osoba1
sudo htpasswd /etc/nginx/.htpasswd osoba2
```

W `/etc/nginx/sites-available/foltiapps.conf`, w bloku `server { ... listen 443 ssl ... }` dodaj:

```nginx
auth_basic "foltiapps";
auth_basic_user_file /etc/nginx/.htpasswd;
```

i przeładuj: `sudo nginx -t && sudo systemctl reload nginx`.
