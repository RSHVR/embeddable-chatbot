#!/bin/sh
# Builds a SvelteKit 2 host against the packed library. Run "pnpm install" at the root first.
#
# The hash of the tarball changes with each build, so a lockfile cannot hold it.
# This script copies the fixture to a temporary folder, installs the locked
# dependencies there, then adds the tarball. The git tree does not change.
# Keep each dependency of the library in the fixture's package.json, so that the
# lockfile holds its version too.
set -eu

fixture=$(cd "$(dirname "$0")" && pwd)
root=$(cd "$fixture/../../.." && pwd)
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

cd "$root"
pnpm run package
pnpm pack --pack-destination "$work/pack"
mv "$work"/pack/*.tgz "$work/embeddable-chatbot.tgz"

mkdir "$work/host"
cd "$fixture"
cp -R package.json pnpm-lock.yaml pnpm-workspace.yaml svelte.config.js vite.config.js src "$work/host"

cd "$work/host"
pnpm install --frozen-lockfile
pnpm add "$work/embeddable-chatbot.tgz"
pnpm run build
