#!/bin/sh
# Run a command in Playwright's Docker image, the same one CI uses
# (.github/workflows/test.yml), so screenshots render exactly as they do there.
# Uses this folder's node_modules; files it writes belong to you, not root.
# CI=1 turns on the screenshot tests (tests/visual.spec.ts).
# NODE_OPTIONS: the build starts Tina's datalayer on "localhost", which Node in
# the image resolves to IPv6 first, while Tina's client connects over IPv4.
# Without this, `tinacms build` fails with "Connection to leader lost".
#
#   sh scripts/playwright-docker.sh npx playwright test
exec docker run --rm --ipc=host \
  -u "$(id -u):$(id -g)" -e HOME=/tmp -e CI=1 -e NODE_OPTIONS=--dns-result-order=ipv4first \
  -v "$PWD":/work -w /work \
  mcr.microsoft.com/playwright:v1.64.1-noble \
  "$@"
