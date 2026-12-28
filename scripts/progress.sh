#!/bin/sh
# Progress of a refresh run, read from its log: sh scripts/progress.sh refresh.log [--watch]
log=${1:?usage: progress.sh <log> [--watch]}
show() {
  now=$(date +%s); start=$(stat -c %W "$log")
  line=$(grep -E '^(search|gap) [0-9]+ of [0-9]+' "$log" | tail -1)
  if grep -q '{ ok:' "$log"; then echo "finished: $(grep '{ ok:' "$log")"; return; fi
  [ -z "$line" ] && { echo "starting"; return; }
  set -- $line; phase=$1; done=$(($2 - 1)); total=${4%:}
  echo "PROGRESS: $done of $total ($phase)"
  echo "elapsed: $(( (now - start) / 60 )) min"
  # The rate is measured within the gap phase only, which is the long one.
  if [ "$phase" = gap ] && [ "$done" -ge 3 ]; then
    first=$(cat "$log.gapstart" 2>/dev/null || { echo "$now $done" | tee "$log.gapstart"; })
    t0=${first% *}; d0=${first#* }
    [ "$done" -gt "$d0" ] && echo "ETA: $(TZ=Asia/Kolkata date -d "@$(( now + (total - done) * (now - t0) / (done - d0) ))" '+%d %b %H:%M') IST"
  fi
  return 0
}
if [ "${2:-}" = --watch ]; then while :; do clear; show; grep -q '{ ok:' "$log" && break; sleep 10; done; else show; fi
