#!/usr/bin/env bash
set -Eeuo pipefail

config_dir=/etc/mosaic-talent
api_env="$config_dir/api.env"
upstream="$config_dir/nginx-upstream.conf"
hostname=api-oracle.mosaictalent.co.za
health_path=/api/TokenAuth/GetAccessToken

exec 9>/run/lock/mosaic-talent-api.lock
flock -n 9
[[ -s "$api_env" && -f "$upstream" ]]
nginx -t

active_port=$(grep -oE '127\.0\.0\.1:(18081|18082)' "$upstream" | cut -d: -f2 || true)
case "$active_port" in
  '') candidate_port=18081 ;;
  18081) candidate_port=18082 ;;
  18082) candidate_port=18081 ;;
  *) echo 'Invalid API upstream' >&2; exit 1 ;;
esac
candidate="mosaic-talent-api-$candidate_port"

previous_upstream=$(mktemp "$config_dir/upstream-backup.XXXXXX")
cp "$upstream" "$previous_upstream"
switched=false
promoted=false
candidate_replaced=false
cleanup() {
  if [[ "$promoted" == false ]]; then
    if [[ "$switched" == true ]]; then
      mv "$previous_upstream" "$upstream"
      systemctl reload nginx
    fi
    if [[ "$candidate_replaced" == true ]]; then
      docker rm -f "$candidate" >/dev/null 2>&1 || true
    fi
  fi
  rm -f "$previous_upstream"
}
trap cleanup EXIT

loaded_image=$(docker load)
[[ "$loaded_image" =~ ^Loaded\ image:\ (mosaic-talent-api:[0-9a-f]{40})$ ]]
image=${BASH_REMATCH[1]}

# Apply committed migrations before replacing the candidate or changing the upstream.
# A fixed name also prevents overlapping migration containers after an interrupted SSH session.
echo "Applying database migrations for $image"
if ! docker run --rm --name mosaic-talent-api-migrations \
  --memory 384m --memory-swap 768m \
  --env-file "$api_env" --entrypoint /app/run-migrations.sh "$image"; then
  echo "Database migrations failed; the current API remains in service" >&2
  exit 1
fi

docker rm -f "$candidate" >/dev/null 2>&1 || true
candidate_replaced=true
docker run -d --name "$candidate" --restart unless-stopped \
  --memory 384m --memory-swap 768m \
  --env-file "$api_env" -p "127.0.0.1:$candidate_port:8080" \
  --entrypoint dotnet "$image" MosaicTalent.Web.Host.dll >/dev/null

healthy=false
for attempt in {1..30}; do
  if curl -fsS --max-time 3 "http://127.0.0.1:$candidate_port$health_path" |
    grep -q '"success"[[:space:]]*:[[:space:]]*true'; then
    healthy=true
    break
  fi
  sleep 2
done
if [[ "$healthy" == false ]]; then
  echo 'Candidate API did not pass its readiness probe' >&2
  exit 1
fi

printf 'proxy_pass http://127.0.0.1:%s;\n' "$candidate_port" > "$upstream.next"
mv "$upstream.next" "$upstream"
switched=true
nginx -t
systemctl reload nginx
curl -fsS --retry 4 --retry-all-errors --max-time 3 \
  --resolve "$hostname:443:127.0.0.1" "https://$hostname$health_path" |
  grep -q '"success"[[:space:]]*:[[:space:]]*true'
promoted=true

if [[ -n "$active_port" ]]; then
  previous_image=$(docker inspect --format '{{.Config.Image}}' "mosaic-talent-api-$active_port")
  docker stop "mosaic-talent-api-$active_port"
  for old_image in $(docker image ls --filter label=com.mosaictalent.oracle-api=true --format '{{.Repository}}:{{.Tag}}'); do
    if [[ "$old_image" != "$image" && "$old_image" != "$previous_image" ]]; then
      docker image rm "$old_image" >/dev/null 2>&1 || true
    fi
  done
fi
docker image prune -f --filter label=com.mosaictalent.oracle-api=true >/dev/null
echo "API promoted on port $candidate_port"
