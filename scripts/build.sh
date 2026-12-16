#!/usr/bin/env bash
set -euo pipefail
export LC_ALL=C TZ=UTC

fail() { printf 'Error: %s\n' "$*" >&2; exit 1; }
[[ $# -eq 0 ]] || fail 'This script takes no arguments.'
for tool in jq zip unzip cmp grep awk mktemp touch chmod cp mv sort find; do
  command -v "$tool" >/dev/null 2>&1 || fail "Required command not found: $tool"
done
if command -v sha256sum >/dev/null 2>&1; then
  checksum=(sha256sum)
elif command -v shasum >/dev/null 2>&1; then
  checksum=(shasum -a 256)
else
  fail 'Install sha256sum or shasum to calculate package checksums.'
fi

project_root=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)
cd -- "$project_root"
skill_path=skills/brain-dump/SKILL.md
source_files=(
  plugin.json .codex-plugin/plugin.json .claude-plugin/plugin.json
  .agents/plugins/marketplace.json .claude-plugin/marketplace.json
  "$skill_path" LICENSE README.md .gitignore .gitattributes
  docs/README.md 'docs/Behavior checks.md' 'docs/Test results.md' scripts/build.sh
  assets/brain-dump-logo.png assets/brain-dump-readme-banner.png
  assets/brain-dump-social-preview.png
  hooks/hooks.json hooks/register.tsx types/index.d.ts
  package.json package-lock.json
)
# The tests and their workflow belong to the source; live test reports and editor leftovers do not.
test_count=0
while IFS= read -r test_file; do
  source_files+=("$test_file")
  test_count=$((test_count + 1))
done < <(find tests .github -type f ! -path 'tests/live/out/*' ! -name '.DS_Store' ! -name '*~' ! -name '*.sw?' | LC_ALL=C sort)
[[ $test_count -gt 0 ]] || fail 'No test or workflow files found under tests and .github.'
for file in "${source_files[@]}"; do
  [[ -f "$file" && ! -L "$file" ]] || fail "Missing file or symbolic link: $file"
  case "$file" in *.png) continue ;; esac
  if grep -Ei '[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}|https://chatgpt\.com/plugins/plugins_|C:[/\\]Users[/\\]' "$file" >/dev/null; then
    fail "Private metadata found in $file"
  fi
done

jq -e -s '
  .[0] as $base | .[1] as $codex | .[2] as $claude |
  length == 3 and
  $base."$schema" == "https://agent-plugins.org/schemas/1.0.0/plugin.schema.json" and
  $base.name == "brain-dump" and
  ($base.version | type == "string" and test("^(0|[1-9][0-9]*)\\.(0|[1-9][0-9]*)\\.(0|[1-9][0-9]*)$")) and
  $base.license == "GPL-3.0-or-later" and
  ($base.description | type == "string" and length > 0) and
  ([$codex, $claude] | all(.[]; .name == $base.name and .version == $base.version and .license == $base.license and .description == $base.description)) and
  $codex.interface == $base.extensions."com.openai".interface and
  ($base.extensions."com.openai".interface.shortDescription | type == "string" and length > 0 and length <= 30) and
  $base.extensions."com.openai".interface.category == "Productivity"
' plugin.json .codex-plugin/plugin.json .claude-plugin/plugin.json >/dev/null || fail 'Invalid or inconsistent manifests.'

jq -e -s --arg plugin_name "$(jq -r '.name' plugin.json)" '
  .[0] as $native | .[1] as $claude |
  $native.name == $claude.name and $native.name == "crongala" and
  ($native.interface.displayName | type == "string" and length > 0) and
  ($native.plugins | any(.name == $plugin_name and .source.source == "local" and
    .source.path == "./" and .policy.installation == "AVAILABLE" and
    .policy.authentication == "ON_INSTALL" and .category == "Productivity")) and
  ($claude.plugins | any(.name == $plugin_name and .source == "./"))
' .agents/plugins/marketplace.json .claude-plugin/marketplace.json >/dev/null || fail 'Invalid or inconsistent marketplace catalogs.'

awk '
  { sub(/\r$/, "") }
  NR == 1 { if ($0 != "---") exit 1; next }
  $0 == "---" { closed = 1; exit }
  /^name: brain-dump$/ { name = 1 }
  /^description: .+/ { description = 1 }
  END { if (!closed || !name || !description) exit 1 }
' "$skill_path" || fail 'Invalid skill frontmatter.'
grep -q 'GNU GENERAL PUBLIC LICENSE' LICENSE &&
  [[ $(wc -c < LICENSE) -gt 30000 ]] || fail 'GPL v3 license is missing or incomplete.'

temp_parent=$(cd -- "${TMPDIR:-/tmp}" && pwd -P)
temp_dir=$(mktemp -d "$temp_parent/brain-dump.XXXXXXXX")
cleanup() {
  # Only remove the temporary directory created by this invocation.
  case "$temp_dir" in "$temp_parent"/brain-dump.*) rm -rf -- "$temp_dir" ;; esac
}
trap cleanup EXIT

make_package() {
  local name=$1 prefix=$2 mode=$3 file entry stage archive
  shift 3
  stage="$temp_dir/$name"
  archive="$temp_dir/$name.zip"
  mkdir -p -- "$stage"
  local entries=()
  for file in "$@"; do
    entry="$prefix$file"
    if [[ "$mode" == skill ]]; then entry="brain-dump/${file##*/}"; fi
    mkdir -p -- "$stage/$(dirname -- "$entry")"
    cp -- "$file" "$stage/$entry"
    chmod 644 "$stage/$entry"
    touch -t 200001010000 "$stage/$entry"
    entries+=("$entry")
  done
  (cd -- "$stage" && zip -X -q "$archive" "${entries[@]}")
  unzip -tq "$archive" >/dev/null
  printf '%s\n' "${entries[@]}" | sort > "$temp_dir/expected"
  unzip -Z1 "$archive" | sort > "$temp_dir/actual"
  cmp -s "$temp_dir/expected" "$temp_dir/actual" || fail "Unexpected archive inventory: $name"
  for file in "$@"; do
    entry="$prefix$file"
    if [[ "$mode" == skill ]]; then entry="brain-dump/${file##*/}"; fi
    unzip -p "$archive" "$entry" | cmp -s - "$file" || fail "Archive content differs: $entry"
  done
  printf 'Verified %s.zip\n' "$name"
}

make_package 'Brain dump (OpenAI)' '' plugin plugin.json .codex-plugin/plugin.json "$skill_path" LICENSE assets/brain-dump-logo.png
make_package 'Brain dump (Claude Code)' 'brain-dump/' plugin .claude-plugin/plugin.json "$skill_path" LICENSE assets/brain-dump-logo.png hooks/hooks.json hooks/register.tsx types/index.d.ts
make_package 'Brain dump (Skill)' '' skill "$skill_path" LICENSE assets/brain-dump-logo.png
make_package 'Brain dump (Source)' 'brain-dump/' source "${source_files[@]}"

[[ ! -L dist ]] || fail 'dist must not be a symbolic link.'
mkdir -p dist
for name in 'Brain dump (OpenAI)' 'Brain dump (Claude Code)' 'Brain dump (Skill)' 'Brain dump (Source)'; do
  [[ ! -L "dist/$name.zip" ]] || fail "Output must not be a symbolic link: $name.zip"
  mv -f -- "$temp_dir/$name.zip" "dist/$name.zip"
  "${checksum[@]}" "dist/$name.zip"
done
