#!/usr/bin/env sh
set -eu

registry=https://registry.npmjs.org/
npm_directory=${TMPDIR:-/tmp}

# Run npm outside the Bun workspace so its devEngines check does not block publishing.
if ! (cd "$npm_directory" && npm whoami --registry "$registry"); then
  printf '%s\n' 'Sign in with (cd /tmp && npm login --registry https://registry.npmjs.org/), then run vp run react:release again.' >&2
  exit 1
fi

vp run react:test
vp run react:pack

version=$(node -p 'require("./packages/react/package.json").version')
tarball="$PWD/dist/erbium-ui-react-$version.tgz"
cd "$npm_directory"
exec npm publish "$tarball" --access public --registry "$registry"
