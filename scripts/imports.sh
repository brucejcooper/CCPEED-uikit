#!/usr/bin/env bash
# Make every example page import exactly the modules its markup uses (one
# <script type="module"> each), as an app's page should. The markers are in
# cmd/ccpeed-docs (moduleUses); its tests fail when a page is out of step.
set -euo pipefail
cd "$(dirname "$0")/.."
go run ./cmd/ccpeed-docs -imports
