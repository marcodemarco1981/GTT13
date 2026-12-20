#!/bin/zsh
cd "${0:A:h}" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
base=http://127.0.0.1:8791
profile=ultra
[[ "$1" == extreme ]] && profile=extreme
ready() {
  curl -fsS --max-time 2 "$base/index.html" 2>/dev/null | grep -q 'TAXI UDINE'
}
launch() {
  open "$base/index.html?view=3d&q=$profile"
}
if ready; then
  launch
  exit $?
fi
python3 avvia-per-iphone.py 8791 127.0.0.1 &
server=$!
trap 'kill "$server" 2>/dev/null' EXIT
for attempt in {1..50}; do
  kill -0 "$server" 2>/dev/null || break
  if ready; then
    print "GTT $profile: lascia aperta questa finestra. Per fermare il server premi Ctrl+C."
    launch || exit 1
    wait "$server"
    exit $?
  fi
  sleep 0.1
done
print -u2 "Avvio non riuscito. Verifica Python 3 e la disponibilità della porta 8791."
exit 1
