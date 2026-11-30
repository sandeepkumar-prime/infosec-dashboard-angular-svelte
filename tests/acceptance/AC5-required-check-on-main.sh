#!/usr/bin/env bash
# AC5 The workflow's check is required on main.
# Observed on GitHub (the pipeline's own token cannot read branch protection), with the person's own gh.
# Usage: tests/acceptance/AC5-required-check-on-main.sh [check-name]
set -euo pipefail
check="${1:-build-and-test}"
repo="$(gh repo view --json nameWithOwner -q .nameWithOwner)"
if ! contexts="$(gh api "repos/$repo/branches/main/protection/required_status_checks" \
  -q '[.contexts[]?, .checks[]?.context] | unique | join(",")' 2>/dev/null)"; then
  contexts=""
fi
if [[ ",$contexts," == *",$check,"* ]]; then
  echo "AC5: PASS - '$check' is a required status check on main (required: $contexts)"
else
  echo "AC5: FAIL - '$check' is not required on main (required: '${contexts:-none}')"
  exit 1
fi
