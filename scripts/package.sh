#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
version=$(node -p "require('./openai/plugin.json').version")
zip_path="dist/duashpi-chatgpt-${version}.zip"

rm -rf dist
mkdir -p dist
(cd openai && zip -q -r -X "../${zip_path}" . -x '.*' -x '*/.*')
echo "${zip_path}"
