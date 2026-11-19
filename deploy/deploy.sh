#!/usr/bin/env bash
set -euo pipefail

if [[ -z "${DEPLOY_HOST:-}" ]]; then
  echo "Ustaw DEPLOY_HOST, np.: DEPLOY_HOST=deploy@foltiapps.pl ./deploy/deploy.sh" >&2
  exit 1
fi

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "==> Budowanie backendu"
(cd "$ROOT_DIR/backend" && ./mvnw -q clean package -DskipTests)
JAR="$(ls "$ROOT_DIR"/backend/target/*.jar | grep -v plain | head -n1)"

echo "==> Budowanie frontendu"
(cd "$ROOT_DIR/frontend" && npm ci && npm run build)
DIST="$ROOT_DIR/frontend/dist/frontend/browser/"

echo "==> Wysyłanie plików na $DEPLOY_HOST"
rsync -az --delete "$DIST" "$DEPLOY_HOST:/var/www/foltiapps/"
rsync -az "$JAR" "$DEPLOY_HOST:/opt/foltiapps/app.jar.new"

echo "==> Restart usługi"
ssh "$DEPLOY_HOST" 'mv /opt/foltiapps/app.jar.new /opt/foltiapps/app.jar && sudo /usr/bin/systemctl restart foltiapps && sleep 15 && systemctl is-active foltiapps'

echo "==> Gotowe: https://foltiapps.pl"
