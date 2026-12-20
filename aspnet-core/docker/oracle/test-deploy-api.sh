#!/usr/bin/env bash
set -Eeuo pipefail

# Exercise the real deploy script in a temporary configuration with simulated commands.
script_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
sandbox=$(mktemp -d)
mkdir "$sandbox/config" "$sandbox/bin"
cleanup() {
  rm -f -- "$sandbox/config/"* "$sandbox/bin/"* "$sandbox/deploy.sh" "$sandbox/deploy.lock" "$sandbox/events" "$sandbox/output" "$sandbox/expected"
  rmdir -- "$sandbox/config" "$sandbox/bin" "$sandbox"
}
trap cleanup EXIT

sed -e 's/\r$//' \
  -e "s|^config_dir=.*|config_dir=\"$sandbox/config\"|" \
  -e "s|^exec 9>.*|exec 9>\"$sandbox/deploy.lock\"|" \
  "$script_dir/deploy-api.sh" > "$sandbox/deploy.sh"
bash -n "$sandbox/deploy.sh"
export EVENTS="$sandbox/events"
export EXPECTED_ENV="$sandbox/config/api.env"
export CANDIDATE_IMAGE=mosaic-talent-api:0123456789abcdef0123456789abcdef01234567
printf '%s\n' 'TEST_ONLY=1' > "$EXPECTED_ENV"

cat > "$sandbox/bin/docker" <<'MOCK'
#!/usr/bin/env bash
set -euo pipefail
case "$1" in
  load)
    echo image-load >> "$EVENTS"
    echo "Loaded image: $CANDIDATE_IMAGE"
    ;;
  run)
    case " $* " in
      *" --entrypoint /app/run-migrations.sh "*)
        [[ "$2" == --rm && "$3" == --name && "$4" == mosaic-talent-api-migrations ]]
        [[ " $* " == *" --env-file $EXPECTED_ENV "* && "${@: -1}" == "$CANDIDATE_IMAGE" ]]
        echo migrate >> "$EVENTS"
        [[ "$MODE" != migration-failure ]]
        ;;
      *" --entrypoint dotnet "*" MosaicTalent.Web.Host.dll "*)
        [[ " $* " == *" --env-file $EXPECTED_ENV "* && " $* " == *" $CANDIDATE_IMAGE "* ]]
        echo candidate-start >> "$EVENTS"
        ;;
      *) echo 'Unexpected Docker run' >&2; exit 1 ;;
    esac
    ;;
  rm) echo "remove-$3" >> "$EVENTS" ;;
  inspect) echo mosaic-talent-api:1111111111111111111111111111111111111111 ;;
  stop) echo "stop-$2" >> "$EVENTS" ;;
  image)
    case "$2" in
      ls) : ;;
      prune) echo image-prune >> "$EVENTS" ;;
      *) exit 1 ;;
    esac
    ;;
  *) echo "Unexpected Docker command: $1" >&2; exit 1 ;;
esac
MOCK
cat > "$sandbox/bin/nginx" <<'MOCK'
#!/usr/bin/env bash
set -eu
[[ "$1" == -t ]]
echo nginx-test >> "$EVENTS"
MOCK
cat > "$sandbox/bin/systemctl" <<'MOCK'
#!/usr/bin/env bash
set -eu
[[ "$*" == 'reload nginx' ]]
echo nginx-reload >> "$EVENTS"
MOCK
cat > "$sandbox/bin/curl" <<'MOCK'
#!/usr/bin/env bash
set -eu
if [[ " $* " == *' https://'* ]]; then
  echo public-probe >> "$EVENTS"
  if [[ "$MODE" == public-failure ]]; then echo '{"success":false}'; exit 0; fi
else
  echo candidate-probe >> "$EVENTS"
  if [[ "$MODE" == readiness-failure ]]; then echo '{"success":false}'; exit 0; fi
fi
echo '{"success":true}'
MOCK
for command in flock sleep; do
  printf '#!/usr/bin/env bash\nexit 0\n' > "$sandbox/bin/$command"
done
chmod +x "$sandbox/bin/"*
export PATH="$sandbox/bin:$PATH"

run_case() {
  export MODE="$1"
  printf 'proxy_pass http://127.0.0.1:18081;\n' > "$sandbox/config/nginx-upstream.conf"
  : > "$EVENTS"
  local status=0
  bash "$sandbox/deploy.sh" > "$sandbox/output" 2>&1 || status=$?
  if [[ "$MODE" == success ]]; then
    [[ "$status" == 0 ]]
    grep -Fxq 'proxy_pass http://127.0.0.1:18082;' "$sandbox/config/nginx-upstream.conf"
    cat > "$sandbox/expected" <<'EXPECTED'
nginx-test
image-load
migrate
remove-mosaic-talent-api-18082
candidate-start
candidate-probe
nginx-test
nginx-reload
public-probe
stop-mosaic-talent-api-18081
image-prune
EXPECTED
    diff -u "$sandbox/expected" "$EVENTS"
    rm -f "$sandbox/expected"
  else
    [[ "$status" != 0 ]]
    grep -Fxq 'proxy_pass http://127.0.0.1:18081;' "$sandbox/config/nginx-upstream.conf"
    ! grep -q '^stop-mosaic-talent-api-18081$' "$EVENTS"
    case "$MODE" in
      migration-failure)
        [[ "$(cat "$EVENTS")" == $'nginx-test\nimage-load\nmigrate' ]]
        grep -Fq 'Database migrations failed' "$sandbox/output"
        ;;
      readiness-failure)
        [[ "$(grep -c '^candidate-probe$' "$EVENTS")" == 30 ]]
        ! grep -q '^nginx-reload$' "$EVENTS"
        [[ "$(tail -n 1 "$EVENTS")" == remove-mosaic-talent-api-18082 ]]
        ;;
      public-failure)
        [[ "$(grep -c '^nginx-reload$' "$EVENTS")" == 2 ]]
        [[ "$(tail -n 1 "$EVENTS")" == remove-mosaic-talent-api-18082 ]]
        ;;
    esac
  fi
  printf 'PASS %s\n' "$MODE"
}
run_case success
run_case migration-failure
run_case readiness-failure
run_case public-failure
