#!/bin/sh
# One command to run the app locally: starts MongoDB if needed, builds the
# pages if they are missing or older than their source, then starts the server.
set -e
cd "$(dirname "$0")/.."
data=${SALESNIPE_DB:-$HOME/salesnipe-db}

if [ ! -f .env ]; then
  cp .env.example .env
  secret=$(node -e 'console.log(require("crypto").randomBytes(32).toString("hex"))')
  sed -i "s/^JWT_SECRET=$/JWT_SECRET=$secret/" .env
  echo "Created .env with a new secret."
fi

# MongoDB is started here only for a local address that nothing is answering.
# One that is already running, such as a Windows service seen from WSL, is used.
uri=${MONGODB_URI:-$(sed -n 's/^MONGODB_URI=//p' .env | tail -1)}
port=$(printf '%s' "${uri:-mongodb://127.0.0.1:27017/salesnipe}" | sed -nE 's#^mongodb://(127\.0\.0\.1|localhost):([0-9]+)/.*#\2#p')
if [ -n "$port" ]; then
  # The time limit matters: under WSL's mirrored networking an empty port can
  # hang instead of refusing the connection.
  if node -e 'setTimeout(()=>process.exit(1),1500);require("net").connect(+process.argv[1],"127.0.0.1").on("connect",()=>process.exit(0)).on("error",()=>process.exit(1))' "$port"; then
    echo "Using the MongoDB already running on port $port."
  else
    mkdir -p "$data"
    mongod --dbpath "$data" --bind_ip 127.0.0.1 --port "$port" --fork --logpath "$data/mongod.log" >/dev/null
    echo "Started MongoDB on port $port (data in $data)."
  fi
fi

[ -d node_modules ] || npm ci --no-audit --no-fund
[ -d src/frontend/node_modules ] || npm ci --prefix src/frontend --no-audit --no-fund
built=src/frontend/build/index.html
if [ ! -f "$built" ] || [ -n "$(find src/frontend/src src/frontend/public -newer "$built" 2>/dev/null)" ]; then
  npm run build --prefix src/frontend
fi

exec node src/backend/server.js
