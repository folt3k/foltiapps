#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="/var/backups/foltiapps"
KEEP_DAYS=14

mkdir -p "$BACKUP_DIR"
pg_dump -Fc foltiapps > "$BACKUP_DIR/foltiapps-$(date +%F_%H%M).dump"
find "$BACKUP_DIR" -name 'foltiapps-*.dump' -mtime +"$KEEP_DAYS" -delete
