#!/usr/bin/env bash
set -euo pipefail

# Live end-to-end smoke verification for ShuttleCoach SEA production deployment:
#   1. GitHub Pages PWA root HTTP 200
#   2. Subpath PWA assets (/ShuttleCoach/manifest.webmanifest, icon, ONNX models)
#   3. Hugging Face Space Tier-2 API /api/v1/health (with cold-start retry)
#   4. Strict CORS preflight for Origin: https://baiz1d.github.io (no wildcard *)

PAGES_URL="${PAGES_URL:-https://baiz1d.github.io/ShuttleCoach/}"
API_URL="${API_URL:-https://ba1z1d-shuttlecoach-api.hf.space}"
ORIGIN="${ORIGIN:-https://baiz1d.github.io}"
CURL_BIN="/usr/bin/curl"
PYTHON_BIN="${PYTHON_BIN:-python3}"

# Ensure PAGES_URL ends with a trailing slash and API_URL does not
[[ "${PAGES_URL}" != */ ]] && PAGES_URL="${PAGES_URL}/"
API_URL="${API_URL%/}"

echo "=== ShuttleCoach SEA Live Deployment Smoke Verification ==="
echo "PAGES_URL : ${PAGES_URL}"
echo "API_URL   : ${API_URL}"
echo "ORIGIN    : ${ORIGIN}"
echo ""

# ---------------------------------------------------------------------------
# Check 1: GitHub Pages root returns HTTP 200
# ---------------------------------------------------------------------------
echo "[1/4] Checking GitHub Pages root (${PAGES_URL})..."
PAGES_STATUS="$("${CURL_BIN}" -fsSL -o /dev/null -w "%{http_code}" --max-time 20 "${PAGES_URL}")"
if [[ "${PAGES_STATUS}" != "200" ]]; then
  echo "FAIL: Expected HTTP 200 from ${PAGES_URL}, got ${PAGES_STATUS}" >&2
  exit 1
fi
echo "PASS: ${PAGES_URL} returned HTTP ${PAGES_STATUS}"
echo ""

# ---------------------------------------------------------------------------
# Check 2: Subpath PWA manifest, icon, and ONNX models resolve under /ShuttleCoach/
# ---------------------------------------------------------------------------
echo "[2/4] Checking subpath PWA assets..."

MANIFEST_URL="${PAGES_URL}manifest.webmanifest"
MANIFEST_BODY="$("${CURL_BIN}" -fsSL --max-time 20 "${MANIFEST_URL}")"
if ! printf '%s' "${MANIFEST_BODY}" | /usr/bin/grep -q '/ShuttleCoach/'; then
  echo "FAIL: ${MANIFEST_URL} does not reference /ShuttleCoach/ subpath" >&2
  exit 1
fi
echo "PASS: ${MANIFEST_URL} returned HTTP 200 and contains /ShuttleCoach/"

ICON_URL="${PAGES_URL}icons/icon-192.svg"
ICON_STATUS="$("${CURL_BIN}" -fsSL -o /dev/null -w "%{http_code}" --max-time 20 "${ICON_URL}")"
if [[ "${ICON_STATUS}" != "200" ]]; then
  echo "FAIL: Expected HTTP 200 from ${ICON_URL}, got ${ICON_STATUS}" >&2
  exit 1
fi
echo "PASS: ${ICON_URL} returned HTTP ${ICON_STATUS}"

for MODEL_FILE in stroke_classifier.onnx landing_mlp.onnx; do
  MODEL_URL="${PAGES_URL}models/${MODEL_FILE}"
  MODEL_STATUS="$("${CURL_BIN}" -fsSL -I -o /dev/null -w "%{http_code}" --max-time 20 "${MODEL_URL}")"
  if [[ "${MODEL_STATUS}" != "200" ]]; then
    echo "FAIL: Expected HTTP 200 (HEAD) from ${MODEL_URL}, got ${MODEL_STATUS}" >&2
    exit 1
  fi
  echo "PASS: ${MODEL_URL} returned HTTP ${MODEL_STATUS}"
done
echo ""

# ---------------------------------------------------------------------------
# Check 3: Hugging Face Space /api/v1/health with cold-start retry
# ---------------------------------------------------------------------------
echo "[3/4] Checking Hugging Face Space health (${API_URL}/api/v1/health)..."
HEALTH_URL="${API_URL}/api/v1/health"
HEALTH_OK=0
HEALTH_BODY=""
MAX_ATTEMPTS=6

for ATTEMPT in $(seq 1 "${MAX_ATTEMPTS}"); do
  HTTP_RESPONSE="$("${CURL_BIN}" -sS -w "\n%{http_code}" --max-time 15 "${HEALTH_URL}" 2>&1 || true)"
  HTTP_CODE="$(printf '%s\n' "${HTTP_RESPONSE}" | tail -n 1)"
  BODY="$(printf '%s\n' "${HTTP_RESPONSE}" | sed '$d')"

  if [[ "${HTTP_CODE}" == "200" ]]; then
    if printf '%s' "${BODY}" | "${PYTHON_BIN}" -c '
import json, sys
data = json.load(sys.stdin)
status = data.get("status")
manifest_available = data.get("manifest_available")
manifest_version = data.get("manifest_version")
assert status == "ok", "status=%r" % (status,)
assert manifest_available is True, "manifest_available=%r" % (manifest_available,)
print("status=%s, manifest_available=%s, manifest_version=%s" % (status, manifest_available, manifest_version))
'; then
      HEALTH_BODY="${BODY}"
      HEALTH_OK=1
      break
    fi
  fi

  echo "  Attempt ${ATTEMPT}/${MAX_ATTEMPTS}: HTTP ${HTTP_CODE:-err} (Space may be waking from 48h sleep)..."
  if [[ "${ATTEMPT}" -lt "${MAX_ATTEMPTS}" ]]; then
    sleep 10
  fi
done

if [[ "${HEALTH_OK}" -ne 1 ]]; then
  echo "FAIL: ${HEALTH_URL} did not return healthy status=ok after ${MAX_ATTEMPTS} attempts." >&2
  echo "Last body: ${HEALTH_BODY:-<empty>}" >&2
  exit 1
fi
echo "PASS: ${HEALTH_URL} returned HTTP 200 with status=ok and manifest_available=true"
echo ""

# ---------------------------------------------------------------------------
# Check 4: Strict CORS preflight for Origin: https://baiz1d.github.io (T-20-01)
# ---------------------------------------------------------------------------
echo "[4/4] Checking CORS preflight on ${HEALTH_URL} for Origin: ${ORIGIN}..."
CORS_HEADERS="$("${CURL_BIN}" -fsSI -X OPTIONS "${HEALTH_URL}" \
  -H "Origin: ${ORIGIN}" \
  -H "Access-Control-Request-Method: GET" \
  --max-time 15 | tr -d '\r')"

if printf '%s\n' "${CORS_HEADERS}" | /usr/bin/grep -iqE '^access-control-allow-origin:[[:space:]]*\*[[:space:]]*$'; then
  echo "FAIL: Wildcard Access-Control-Allow-Origin: * detected (violates T-20-01)" >&2
  exit 1
fi

if ! printf '%s\n' "${CORS_HEADERS}" | /usr/bin/grep -iqE "^access-control-allow-origin:[[:space:]]*${ORIGIN}[[:space:]]*$"; then
  echo "FAIL: Missing Access-Control-Allow-Origin: ${ORIGIN} in preflight response:" >&2
  printf '%s\n' "${CORS_HEADERS}" >&2
  exit 1
fi
echo "PASS: CORS preflight returned Access-Control-Allow-Origin: ${ORIGIN} (no wildcard)"
echo ""
echo "=== ALL 4 LIVE DEPLOYMENT SMOKE CHECKS PASSED ==="
