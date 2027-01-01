#!/bin/sh
# Publishes dist/ as the only content of the gh-pages branch, without touching your working files.
set -e
touch dist/.nojekyll
export GIT_INDEX_FILE="$(git rev-parse --absolute-git-dir)/pages-index"
git --work-tree=dist add -A .
commit=$(git commit-tree "$(git write-tree)" -m "Publish site")
# Forced on purpose: gh-pages only ever holds generated files.
git push --force origin "$commit:refs/heads/gh-pages"
