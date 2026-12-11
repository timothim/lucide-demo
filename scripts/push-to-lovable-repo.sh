#!/usr/bin/env bash
# Put this repository's site on top of the repository Lovable created when the project was linked to GitHub.
#
#   scripts/push-to-lovable-repo.sh git@github.com:<owner>/<repository>.git
#
# Lovable creates the linked repository itself, with its own history. This script does not rewrite that history
# and does not force-push: it starts from Lovable's main, copies in every file this repository added or changed
# since the scaffold, removes the files of Lovable's first build that this repository replaced, and makes one
# ordinary commit on a branch named lovable-sync. Files Lovable manages and we did not touch (AGENTS.md,
# .lovable/, bun.lock, the favicon) stay as Lovable has them. It prints the push command and does not push.
set -euo pipefail

url="${1:?usage: scripts/push-to-lovable-repo.sh <git url of the repository Lovable created>}"
cd "$(git rev-parse --show-toplevel)"

if [ -n "$(git status --porcelain)" ]; then
  echo "commit or stash your changes first" >&2
  exit 1
fi
if git log --format=%ae main | sort -u | grep -v -E '^[0-9]+\+timothim@users\.noreply\.github\.com$'; then
  echo "a commit on main carries an address other than the GitHub noreply one: fix it before pushing" >&2
  exit 1
fi

git remote get-url origin >/dev/null 2>&1 || git remote add origin "$url"
git fetch origin main
scaffold="$(git rev-list --max-parents=0 main)"

git checkout -B lovable-sync origin/main
# Files of Lovable's first build that this repository replaced or dropped.
for directory in src/components/lucide src/lib src/film src/data src/config public/fonts; do
  git ls-tree -r --name-only origin/main -- "$directory" | while read -r path; do
    git cat-file -e "main:$path" 2>/dev/null || git rm -q "$path"
  done
done
# Everything this repository added or changed since the scaffold, as it is on main.
git diff --name-only --diff-filter=AM "$scaffold" main | while read -r path; do
  mkdir -p "$(dirname "$path")"
  git show "main:$path" > "$path"
  git add "$path"
done
chmod +x scripts/push-to-lovable-repo.sh
git add scripts/push-to-lovable-repo.sh

git commit -q -m "The demo site, developed in the repository

Replaces the components of Lovable's first build with the versions developed
locally: a replay driven by one time value, the risk figure, the finding, the
hybrid flow, the film route and its recorder. The data file is the extractor's.

Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>"
git log --format='%h %ae %s' -3
echo
echo "Ready on branch lovable-sync. Review with: git diff origin/main lovable-sync --stat"
echo "Then publish it to the linked repository's main branch (a plain push of lovable-sync to main, no force)."
