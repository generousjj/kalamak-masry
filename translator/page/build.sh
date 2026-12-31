#!/bin/sh
# Rebuilds public/engine.js after the dictionary changes. Run from the repository root.
node_modules/.bin/esbuild translator/page/engine.ts --bundle --minify --format=esm --charset=utf8 --outfile=translator/public/engine.js
