# shellcheck shell=bash
# Shared helpers: output, logging, command execution, prompts, small utilities.
# Sourced by setup.sh; nothing here changes the system on its own.

# ---------------------------------------------------------------------------
# Output
# ---------------------------------------------------------------------------

setup_colors() {
  if [[ ${OPT_COLOR:-1} == 1 && -t 1 && -z ${NO_COLOR:-} && ${TERM:-dumb} != dumb ]]; then
    C_RST=$'\033[0m' C_BOLD=$'\033[1m' C_DIM=$'\033[2m'
    C_RED=$'\033[31m' C_GRN=$'\033[32m' C_YLW=$'\033[33m' C_BLU=$'\033[34m' C_CYN=$'\033[36m'
  else
    C_RST='' C_BOLD='' C_DIM='' C_RED='' C_GRN='' C_YLW='' C_BLU='' C_CYN=''
  fi
}

log() {
  [[ -n ${LOG_FILE:-} ]] || return 0
  printf '%s %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$*" >>"$LOG_FILE"
}

say()   { printf '%s\n' "$*"; log "$*"; }
title() { printf '\n%s%s%s\n' "$C_BOLD" "$*" "$C_RST"; log "## $*"; }
step()  { printf '\n%s==>%s %s%s%s\n' "$C_BLU" "$C_RST" "$C_BOLD" "$*" "$C_RST"; log "==> $*"; }
info()  { printf '    %s\n' "$*"; log "    $*"; }
ok()    { printf '  %s[ok]%s %s\n' "$C_GRN" "$C_RST" "$*"; log "[ok] $*"; }
warn()  { printf '  %s[warn]%s %s\n' "$C_YLW" "$C_RST" "$*" >&2; log "[warn] $*"; }
err()   { printf '  %s[error]%s %s\n' "$C_RED" "$C_RST" "$*" >&2; log "[error] $*"; }
hint()  { printf '         %s%s%s\n' "$C_DIM" "$*" "$C_RST" >&2; log "         $*"; }

die() {
  err "$1"
  shift || true
  local line
  for line in "$@"; do hint "$line"; done
  exit "${DIE_CODE:-1}"
}

# Exit code 2: the host is in a state the installer will not change on its own.
block_exit() {
  DIE_CODE=2 die "$@"
}

# Run a command, sending its output to the log only. Never pass secrets as
# arguments: they would be written to the log. Use stdin or environment instead.
run() {
  log "+ $*"
  local rc=0
  if [[ -n ${LOG_FILE:-} ]]; then
    "$@" >>"$LOG_FILE" 2>&1 || rc=$?
  else
    "$@" >/dev/null 2>&1 || rc=$?
  fi
  if (( rc != 0 )); then
    err "Command failed (exit $rc): $*"
    if [[ -n ${LOG_FILE:-} ]]; then
      hint "Last lines of $LOG_FILE:"
      tail -n 15 "$LOG_FILE" | sed 's/^/           /' >&2
    fi
  fi
  return "$rc"
}

# Like run, but shows the command's output live (long steps such as image builds).
run_visible() {
  log "+ $*"
  local rc=0 st
  if [[ -n ${LOG_FILE:-} ]]; then
    set +e
    "$@" 2>&1 | tee -a "$LOG_FILE" | sed -u 's/^/      /'
    st=("${PIPESTATUS[@]}")
    set -e
    rc=${st[0]}
  else
    "$@" || rc=$?
  fi
  (( rc == 0 )) || err "Command failed (exit $rc): $*"
  return "$rc"
}

# ---------------------------------------------------------------------------
# Prompts
# ---------------------------------------------------------------------------

is_interactive() { [[ -t 0 && ${OPT_YES:-0} == 0 ]]; }

# confirm "Question" -> 0 yes / 1 no. With --yes it answers yes; without a
# terminal and without --yes it answers no.
confirm() {
  local q=$1 reply
  if [[ ${OPT_YES:-0} == 1 ]]; then log "confirm: '$q' -> yes (--yes)"; return 0; fi
  if [[ ! -t 0 ]]; then log "confirm: '$q' -> no (no terminal)"; return 1; fi
  read -r -p "  $q [y/N] " reply || return 1
  log "confirm: '$q' -> ${reply:-<empty>}"
  [[ $reply =~ ^[Yy]([Ee][Ss])?$ ]]
}

# ask VAR "Question" "default"
ask() {
  local __var=$1 q=$2 def=${3:-} reply
  if ! is_interactive; then printf -v "$__var" '%s' "$def"; return 0; fi
  if [[ -n $def ]]; then
    read -r -p "  $q [$def]: " reply || reply=''
  else
    read -r -p "  $q: " reply || reply=''
  fi
  printf -v "$__var" '%s' "${reply:-$def}"
  log "ask: '$q' -> ${reply:-<default>}"
}

# ---------------------------------------------------------------------------
# Utilities
# ---------------------------------------------------------------------------

have() { command -v "$1" >/dev/null 2>&1; }

# Note: never pipe a command into "grep -q" in this code base. Under pipefail,
# grep exits at the first match, the writer gets SIGPIPE, and the pipeline
# reports failure. Capture the output first, then match it.
pkg_installed() {
  local st
  st=$(dpkg-query -W -f='${Status}' "$1" 2>/dev/null || true)
  [[ $st == *"install ok installed"* ]]
}

# ver_ge A B: true when version A >= B (dotted numbers, leading v ignored).
ver_ge() {
  local a=${1#v} b=${2#v}
  [[ $(printf '%s\n%s\n' "$a" "$b" | sort -V | head -n1) == "$b" ]]
}

# Random string from a character class, without SIGPIPE under pipefail
# (every stage reads its whole input).
rand_chars() {
  local n=$1 class=${2:-A-Za-z0-9} s
  s=$(head -c 4096 /dev/urandom | LC_ALL=C tr -dc "$class" | cut -c "1-$n")
  [[ ${#s} -eq $n ]] || die "Could not generate random data."
  printf '%s' "$s"
}

# Password with upper, lower, digit and one of the symbols ".-" (Wazuh API rules;
# no characters that need quoting in YAML, Compose or shell).
gen_password() {
  local len=${1:-24} core sym
  core=$(rand_chars $((len - 4)) 'A-Za-z0-9')
  sym=$(rand_chars 1 '.-')
  printf '%s%s%s%s%s' "$(rand_chars 1 'A-Z')" "$core" "$(rand_chars 1 'a-z')" "$sym" "$(rand_chars 1 '0-9')"
}

timestamp() { date -u +%Y%m%dT%H%M%SZ; }

# backup_file FILE: copy FILE to FILE.bak-<timestamp> with the same mode.
backup_file() {
  local f=$1 b
  [[ -e $f ]] || return 0
  b="$f.bak-$(timestamp)"
  cp -p -- "$f" "$b"
  log "backup: $f -> $b"
  info "Backed up $(basename "$f") to $b"
}

# Write stdin to FILE atomically with MODE (and optional OWNER), backing up
# an existing file that differs. Returns 0 if written, 1 if unchanged.
write_file() {
  local f=$1 mode=$2 owner=${3:-root:root} tmp
  tmp=$(mktemp "${f}.tmp.XXXXXX")
  cat >"$tmp"
  if [[ -e $f ]] && cmp -s "$tmp" "$f"; then
    rm -f -- "$tmp"
    return 1
  fi
  [[ -e $f ]] && backup_file "$f"
  chmod "$mode" "$tmp"
  chown "$owner" "$tmp"
  mv -f -- "$tmp" "$f"
  log "wrote $f ($mode $owner)"
  return 0
}

# Read KEY=value from an env file without sourcing it (values may contain $).
env_get() {
  local file=$1 key=$2 line
  [[ -r $file ]] || return 1
  line=$(grep -E "^${key}=" "$file" | tail -n1) || return 1
  line=${line#*=}
  line=${line%\'}; line=${line#\'}
  line=${line%\"}; line=${line#\"}
  printf '%s' "$line"
}

# IPv4 helpers for subnet overlap checks.
ip2int() {
  local IFS=. a b c d
  read -r a b c d <<<"$1"
  echo $(( (a << 24) + (b << 16) + (c << 8) + d ))
}

cidr_overlap() {
  local n1=${1%/*} p1=${1#*/} n2=${2%/*} p2=${2#*/} p m
  [[ $1 == */* ]] || p1=32
  [[ $2 == */* ]] || p2=32
  p=$(( p1 < p2 ? p1 : p2 ))
  (( p == 0 )) && return 0
  m=$(( (0xFFFFFFFF << (32 - p)) & 0xFFFFFFFF ))
  (( ($(ip2int "$n1") & m) == ($(ip2int "$n2") & m) ))
}

join_by() {
  local sep=$1 out='' x
  shift
  for x in "$@"; do out+=${out:+$sep}$x; done
  printf '%s\n' "$out"
}

human_gib() { awk -v k="$1" 'BEGIN { printf "%.1f GiB", k / 1048576 }'; }
