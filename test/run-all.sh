#!/bin/bash
# Runs every suite and prints ONE line per suite (exit code + last meaningful line).
# usage: bash test/run-all.sh [regex-of-suite-names]
cd "$(dirname "$0")/.." || exit 1
node build.js test >/dev/null 2>&1 || { echo "build:test FAILED"; exit 1; }
LC_DEBUG=1 node build.js html >/dev/null 2>&1 || { echo "build:debug FAILED"; exit 1; }
node build.js html >/dev/null 2>&1 || { echo "build:prod FAILED"; exit 1; }
fail=0
for f in test/*.test.js; do
  n=$(basename "$f" .test.js)
  if [ -n "$1" ] && ! [[ "$n" =~ $1 ]]; then continue; fi
  timeout 420 node "$f" >"/tmp/t_$n.log" 2>&1; code=$?
  last=$(grep -v "accounts.google\|agent-proxy\|redirector\|If a host\|Allowed domains\|Use the Read\|^-\|^$" "/tmp/t_$n.log" | tail -1 | cut -c1-150)
  [ $code -ne 0 ] && fail=$((fail+1))
  echo "$n exit=$code | $last"
done
echo "DONE failed=$fail"
