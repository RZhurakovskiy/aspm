#!/bin/sh
set -eu

cat > /output/config.js <<EOF
window.APP_CONFIG = {
  BASE_URI: '${BASE_URI:-}',
  BASE_DOMAIN: '${BASE_DOMAIN:-}',
  BASE_LOCATION: '${BASE_LOCATION:-}',
  SIDEBAR_URL: '${SIDEBAR_URL:-}',
  LABEL_DRIVER_URL: '${LABEL_DRIVER_URL:-}'
}
EOF
