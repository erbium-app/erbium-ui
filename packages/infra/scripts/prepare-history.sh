#!/bin/sh
set -eu

repository=$(CDPATH='' cd -- "$(dirname -- "$0")/../../.." && pwd)
shallow=$(git -C "$repository" rev-parse --is-shallow-repository)

if [ "$shallow" = true ]; then
  commit=$(git -C "$repository" rev-parse HEAD)
  # A detached maintenance job can still write into a disposable checkout during cleanup.
  git -C "$repository" fetch --no-auto-maintenance --unshallow --no-tags origin "$commit"
fi
