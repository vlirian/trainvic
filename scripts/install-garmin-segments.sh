#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
CIQ_DIR="$ROOT_DIR/garmin/connectiq/trainvic-segments"
OUTPUT_DIR="$CIQ_DIR/bin"
OUTPUT_PRG="$OUTPUT_DIR/TrainvicSegments.prg"
DEVICE="${1:-edge840}"

MONKEYC_BIN="${MONKEYC_BIN:-}"
if [[ -z "$MONKEYC_BIN" ]]; then
  if command -v monkeyc >/dev/null 2>&1; then
    MONKEYC_BIN="$(command -v monkeyc)"
  else
    SDK_CFG="$HOME/Library/Application Support/Garmin/ConnectIQ/current-sdk.cfg"
    if [[ -f "$SDK_CFG" ]]; then
      SDK_PATH="$(cat "$SDK_CFG")"
      if [[ -x "$SDK_PATH/bin/monkeyc" ]]; then
        MONKEYC_BIN="$SDK_PATH/bin/monkeyc"
      fi
    fi
  fi
fi

if [[ -z "$MONKEYC_BIN" || ! -x "$MONKEYC_BIN" ]]; then
  echo "Error: no se encontró monkeyc."
  echo "Define MONKEYC_BIN o instala Connect IQ SDK."
  exit 1
fi

KEY_FILE="$CIQ_DIR/developer_key_rsa.der"
if [[ ! -f "$KEY_FILE" ]]; then
  echo "Generando clave de firma local en: $KEY_FILE"
  openssl genrsa -out "$CIQ_DIR/developer_key_rsa.pem" 2048 >/dev/null 2>&1
  openssl pkcs8 -topk8 -inform PEM -outform DER -in "$CIQ_DIR/developer_key_rsa.pem" -nocrypt -out "$KEY_FILE"
fi

mkdir -p "$OUTPUT_DIR"

echo "Compilando data field para dispositivo: $DEVICE"
(
  cd "$CIQ_DIR"
  "$MONKEYC_BIN" -f monkey.jungle -o "$OUTPUT_PRG" -d "$DEVICE" -y "$KEY_FILE"
)

if [[ ! -f "$OUTPUT_PRG" ]]; then
  echo "Error: no se generó el archivo $OUTPUT_PRG"
  exit 1
fi

detect_mount() {
  local candidates=()
  if [[ -d /Volumes ]]; then
    while IFS= read -r -d '' d; do
      candidates+=("$d")
    done < <(find /Volumes -maxdepth 2 -type d \( -name GARMIN -o -name Apps -o -name APPS \) -print0 2>/dev/null || true)
  fi

  for c in "${candidates[@]-}"; do
    if [[ "$c" == */GARMIN ]]; then
      echo "$(dirname "$c")"
      return 0
    fi
    if [[ "$c" == */Apps || "$c" == */APPS ]]; then
      echo "$(dirname "$(dirname "$c")")"
      return 0
    fi
  done
  return 1
}

GARMIN_MOUNT="${GARMIN_MOUNT:-}"
if [[ -z "$GARMIN_MOUNT" ]]; then
  if mount_point="$(detect_mount)"; then
    GARMIN_MOUNT="$mount_point"
  fi
fi

if [[ -z "$GARMIN_MOUNT" || ! -d "$GARMIN_MOUNT" ]]; then
  echo "Compilado OK: $OUTPUT_PRG"
  echo "No se detectó el Garmin montado."
  echo "Conecta el dispositivo por USB y ejecuta:"
  echo "  GARMIN_MOUNT=/ruta/al/dispositivo $0 $DEVICE"
  exit 0
fi

TARGET_APPS=""
if [[ -d "$GARMIN_MOUNT/GARMIN/Apps" ]]; then
  TARGET_APPS="$GARMIN_MOUNT/GARMIN/Apps"
elif [[ -d "$GARMIN_MOUNT/GARMIN/APPS" ]]; then
  TARGET_APPS="$GARMIN_MOUNT/GARMIN/APPS"
elif [[ -d "$GARMIN_MOUNT/Apps" ]]; then
  TARGET_APPS="$GARMIN_MOUNT/Apps"
elif [[ -d "$GARMIN_MOUNT/APPS" ]]; then
  TARGET_APPS="$GARMIN_MOUNT/APPS"
fi

if [[ -z "$TARGET_APPS" ]]; then
  echo "Compilado OK: $OUTPUT_PRG"
  echo "No se encontró carpeta Apps/APPS en el Garmin."
  echo "Copia manualmente el PRG generado en:"
  echo "  $OUTPUT_PRG"
  exit 0
fi

cp "$OUTPUT_PRG" "$TARGET_APPS/TrainvicSegments.prg"
sync || true

echo "Instalación completada:"
echo "  $TARGET_APPS/TrainvicSegments.prg"
echo "Expulsa el Garmin de forma segura y reinícialo."
