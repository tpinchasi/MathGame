#!/bin/zsh
# Publishes the committed state of public/ to the web version of the game (GitHub Pages):
#   https://tpinchasi.github.io/MathGame/
# The gh-pages branch holds only the contents of public/. Files that git ignores are not published.
set -e
cd "$(dirname "$0")/.."
if [ -n "$(git status --porcelain -- public)" ]; then
  echo "public/ has changes that are not committed; commit them first." >&2
  exit 1
fi
SHA=$(git subtree split --quiet --prefix=public HEAD)
git push origin "${SHA}:refs/heads/gh-pages"
echo "published; the site updates within a minute or two: https://tpinchasi.github.io/MathGame/"
