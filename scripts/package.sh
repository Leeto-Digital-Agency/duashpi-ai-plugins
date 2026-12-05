#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
version=$(node -p "require('./openai/plugin.json').version")
rm -rf dist
mkdir -p dist
(cd openai && zip -q -r -X "../dist/duashpi-chatgpt-${version}.zip" . -x '.*' -x '*/.*')
(cd claude && zip -q -r -X "../dist/duashpi-claude-${version}.zip" . -x '*.DS_Store')
ls dist/*.zip
