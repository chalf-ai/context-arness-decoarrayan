set -eu
test "$(git branch --show-current)" = main
git diff --cached --name-only | grep -qx README.md
git diff --cached --diff-filter=A --name-only | grep '^checkpoints/.*\.md$' > /dev/null
git diff --cached --name-only | grep '^checkpoints/.*\.md$' | while read -r f; do
 git show :README.md | grep -Fq "($f)" || exit 1
 git show ":$f" | grep -q . || exit 1
done
git diff --cached --check
