#!/usr/bin/env bash
set -euo pipefail

DB_PATH="${SKYTALES_DB_PATH:-/var/lib/skytales/skytales.db}"
BACKUP_DIR="${SKYTALES_BACKUP_DIR:-/var/backups/skytales}"
KEEP_COUNT="${SKYTALES_BACKUP_KEEP:-14}"

if [ ! -f "$DB_PATH" ]; then
  echo "SQLite database not found at $DB_PATH" >&2
  exit 1
fi

mkdir -p "$BACKUP_DIR"
STAMP="$(date -u +%Y%m%d-%H%M%S)"
TMP_DB="$(mktemp /tmp/skytales-backup.XXXXXX.db)"
DEST_FILE="$BACKUP_DIR/skytales-$STAMP.db.gz"

cleanup() {
  rm -f "$TMP_DB"
}
trap cleanup EXIT

sqlite3 "$DB_PATH" ".backup '$TMP_DB'"
gzip -c "$TMP_DB" > "$DEST_FILE"
chmod 600 "$DEST_FILE"

# Keep only the newest KEEP_COUNT archives.
ls -1t "$BACKUP_DIR"/skytales-*.db.gz 2>/dev/null | tail -n +"$((KEEP_COUNT + 1))" | xargs -r rm -f

echo "Backup written: $DEST_FILE ($(wc -c < "$DEST_FILE") bytes)"
