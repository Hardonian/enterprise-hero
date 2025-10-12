#!/usr/bin/env bash
set -euo pipefail
DATE="$(date -u +%Y.%m.%d)"
SEQ="${GITHUB_RUN_NUMBER:-local}"
echo "v${DATE}-${SEQ}"
