#!/usr/bin/env bash
MVN_BIN="$HOME/.local/bin/mvn"
if [ ! -x "$MVN_BIN" ]; then
    MVN_BIN="/tmp/apache-maven-3.9.9/bin/mvn"
fi
if [ ! -x "$MVN_BIN" ]; then
    which mvn >/dev/null 2>&1 && MVN_BIN="mvn"
fi
exec "$MVN_BIN" "$@"
