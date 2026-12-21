#!/usr/bin/env bash
# Downloads a paraphraser model for https://rsrohan.github.io/paraphraser/ into ~/Downloads,
# using 8 parallel connections (much faster than the browser's single connection on some networks).
# Run it again to continue an interrupted download.
#
# Usage: bash download-model.sh [1.5b|3b] [f16|f32]
#   or:  curl -fsSL https://rsrohan.github.io/paraphraser/download-model.sh | bash -s 1.5b f16
set -euo pipefail

size="${1:-1.5b}"; prec="${2:-f16}"
case "$size" in
  1.5b|1.5B) base="Qwen2.5-1.5B-Instruct"; lib="Qwen2-1.5B-Instruct" ;;
  3b|3B)     base="Qwen2.5-3B-Instruct";   lib="Qwen2.5-3B-Instruct" ;;
  *) echo "First argument must be 1.5b or 3b" >&2; exit 1 ;;
esac
case "$prec" in f16|f32) ;; *) echo "Second argument must be f16 or f32" >&2; exit 1 ;; esac

quant="q4${prec}_1"
repo="mlc-ai/${base}-${quant}-MLC"
dest="$HOME/Downloads/${base}-${quant}-MLC"
libfile="${lib}-${quant}_cs1k-webgpu.wasm"
libbase="https://raw.githubusercontent.com/mlc-ai/binary-mlc-llm-libs/main/web-llm-models/v0_2_87/base"

mkdir -p "$dest"
echo "Model:  $repo"
echo "Folder: $dest"

files=$(curl -fsSL "https://huggingface.co/api/models/$repo/tree/main" \
  | grep -o '"path":"[^"]*"' | cut -d'"' -f4 | grep -vE '^(\.gitattributes|README\.md)$')
total=$(printf '%s\n' $files | wc -l | tr -d ' ')
echo "Files:  $total (8 at a time)"

export dest repo
fetch_one() {
  f="$1"
  [ -f "$dest/$f" ] && { echo "  have $f"; return 0; }
  curl -fsSL --retry 8 --retry-delay 3 --retry-all-errors -C - -o "$dest/$f.part" \
    "https://huggingface.co/$repo/resolve/main/$f" && mv "$dest/$f.part" "$dest/$f" && echo "  done $f"
}
export -f fetch_one
printf '%s\n' $files | xargs -P 8 -I{} bash -c 'fetch_one "$@"' _ {}

if [ ! -f "$dest/$libfile" ]; then
  curl -fsSL --retry 8 --retry-all-errors -o "$dest/$libfile.part" "$libbase/$libfile" && mv "$dest/$libfile.part" "$dest/$libfile"
fi
echo "  done $libfile"

missing=0
for f in $files; do [ -f "$dest/$f" ] || { echo "Missing: $f" >&2; missing=1; }; done
if [ "$missing" = 1 ]; then echo "Some files did not finish. Run the same command again to continue." >&2; exit 1; fi

echo
echo "All files downloaded ($(du -sh "$dest" | cut -f1))."
echo "Now open https://rsrohan.github.io/paraphraser/, click \"Slow download? Load the model from your computer\","
echo "then choose the folder: $dest"
