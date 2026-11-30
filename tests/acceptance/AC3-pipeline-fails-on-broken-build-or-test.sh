#!/usr/bin/env bash
# AC3 The workflow fails when the build fails, and fails when a test fails.
# Observed on GitHub, so it runs outside the pipeline, with the person's own gh:
# two throwaway branches off the current commit, one breaking the build and one adding a failing test,
# each opened as a draft pull request (the workflow runs on pull requests). Each run must end in failure
# at the expected step. The pull requests are closed and the branches deleted afterwards.
# Usage: tests/acceptance/AC3-pipeline-fails-on-broken-build-or-test.sh [base-branch]
set -euo pipefail
base="${1:-$(git rev-parse --abbrev-ref HEAD)}"
repo="$(gh repo view --json nameWithOwner -q .nameWithOwner)"
stamp="$(date +%s)"
tmp="$(mktemp -d)"
status=0
created=()

cleanup() {
  for b in "${created[@]}"; do
    pr="$(gh pr list -R "$repo" --head "$b" --state open --json number -q '.[0].number' || true)"
    [ -n "$pr" ] && gh pr close -R "$repo" "$pr" >/dev/null || true
    git push -q origin --delete "$b" >/dev/null 2>&1 || true
  done
  git worktree remove --force "$tmp" >/dev/null 2>&1 || true
}
trap cleanup EXIT

git worktree add -q --detach "$tmp" HEAD

# $1 branch suffix, $2 expected failing step name, $3 commit message, then a function name that makes the break
try_case() {
  local suffix="$1" step="$2" msg="$3" breaker="$4"
  local branch="ac3/${suffix}-${stamp}"
  git -C "$tmp" checkout -q --detach HEAD
  git -C "$tmp" checkout -q -B "$branch"
  "$breaker"
  git -C "$tmp" add -A
  git -C "$tmp" commit -q -m "AC3 throwaway: $msg"
  git -C "$tmp" push -q -u origin "$branch"
  created+=("$branch")
  gh pr create -R "$repo" --draft --base "$base" --head "$branch" \
    --title "AC3 throwaway: $msg (closed by the script)" --body "Throwaway for AC3; closed and deleted by the script." >/dev/null
  local sha run=""
  sha="$(git -C "$tmp" rev-parse HEAD)"
  for _ in $(seq 1 60); do
    run="$(gh run list -R "$repo" --commit "$sha" --event pull_request --json databaseId -q '.[0].databaseId' || true)"
    [ -n "$run" ] && break
    sleep 5
  done
  if [ -z "$run" ]; then echo "AC3 $suffix: FAIL - no run started for $sha"; status=1; git -C "$tmp" checkout -q --detach "$base_sha"; return; fi
  gh run watch -R "$repo" "$run" --exit-status >/dev/null 2>&1 || true
  local conclusion failed url
  conclusion="$(gh run view -R "$repo" "$run" --json conclusion -q .conclusion)"
  failed="$(gh run view -R "$repo" "$run" --json jobs -q '[.jobs[].steps[] | select(.conclusion=="failure") | .name] | join(",")')"
  url="$(gh run view -R "$repo" "$run" --json url -q .url)"
  if [ "$conclusion" = "failure" ] && [ "$failed" = "$step" ]; then
    echo "AC3 $suffix: PASS - run $url ended in failure at step '$failed'"
  else
    echo "AC3 $suffix: FAIL - run $url conclusion '$conclusion', failed steps '$failed' (expected failure at '$step')"
    status=1
  fi
  git -C "$tmp" checkout -q --detach "$base_sha"
}

base_sha="$(git rev-parse HEAD)"

break_build() { printf '\nexport const broken = ;\n' >> "$tmp/src/main.ts"; }
break_test() {
  cat > "$tmp/src/lib/core/ac3-red.test.ts" <<'TS'
import { it, expect } from 'vitest';
it('AC3 throwaway: a failing test', () => { expect(1).toBe(2); });
TS
}

try_case build-error Build "a build error" break_build
try_case failing-test Test "a failing test" break_test
exit "$status"
