# only-pictures.sh <folder>: fails unless it holds nothing but plain .png, .txt and .log files that are what their names say
set -u; [ -d "$1" ] || { echo "no folder $1"; exit 1; }
bad=$(find "$1" -mindepth 1 \( ! -type f -o ! \( -name '*.png' -o -name '*.txt' -o -name '*.log' \) -o -size +20M \) -print)
for f in $(find "$1" -type f -name '*.png'); do [ "$(head -c 8 "$f" | od -An -tx1 | tr -d ' \n')" = 89504e470d0a1a0a ] || bad="$bad $f"; done
for f in $(find "$1" -type f \( -name '*.txt' -o -name '*.log' \)); do case $(head -c 4 "$f" | od -An -tx1 | tr -d ' \n') in 1f8b*|504b0304|7f454c46|cffaedfe) bad="$bad $f";; esac; done
[ -z "$bad" ] && echo "only pictures and logs: $(find "$1" -type f | wc -l) files" || { echo "these may not be uploaded:"; echo "$bad"; exit 1; }
