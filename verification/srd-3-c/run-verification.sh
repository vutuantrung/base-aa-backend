#!/bin/sh
set -eu

# Invoke from the already prepared disposable source snapshot. The verifier
# reuses node_modules and builds only into a fresh task-owned directory.
SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
SOURCE_ROOT=$(pwd -P)
if [ ! -d "$SOURCE_ROOT/node_modules/socket.io" ] || [ ! -d "$SOURCE_ROOT/node_modules/tsx" ] || [ ! -d "$SOURCE_ROOT/node_modules/typescript" ]; then
  echo "Expected verified installed dependencies in $SOURCE_ROOT" >&2
  exit 2
fi

export SRD3C_SOURCE_ROOT="$SOURCE_ROOT"
export SRD3C_SOURCE_ARCHIVE=${SRD3C_SOURCE_ARCHIVE:-/tmp/srd3b-current-source.tar}
export PATH=/home/parker/.nvm/versions/node/v22.23.5/bin:/usr/bin:/bin
exec node --import tsx "$SCRIPT_DIR/runtime-verifier.mjs"
