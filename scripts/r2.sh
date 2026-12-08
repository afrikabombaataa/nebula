#!/usr/bin/env bash
# Cut tiles one image at a time and upload them to Cloudflare R2.
# Needs: RES, R2_ACCOUNT_ID, R2_BUCKET, R2_PUBLIC_URL, AWS_* credentials, REBUILD.
set -euo pipefail

BASE="${R2_PUBLIC_URL%/}/r$RES"
EP="https://$R2_ACCOUNT_ID.r2.cloudflarestorage.com"
mkdir -p build

if [ "${REBUILD:-false}" != "true" ] && curl -sf "$BASE/tiles.json" -o build/tiles.json; then
  echo "Tiles for $RES% are already in R2, skipping the cut"
  exit 0
fi

aws configure set default.s3.max_concurrent_requests 64
for name in $(python -c "import json; print(' '.join(json.load(open('images.json'))))"); do
  python scripts/tiles.py "$RES" build --url "$BASE/" --only "$name"
  echo "$name: uploading"
  aws s3 sync "build/${name}_files" "s3://$R2_BUCKET/r$RES/${name}_files" \
    --endpoint-url "$EP" --only-show-errors \
    --cache-control "public, max-age=31536000, immutable"
  rm -rf "build/${name}_files"
done

aws s3 cp build/tiles.json "s3://$R2_BUCKET/r$RES/tiles.json" \
  --endpoint-url "$EP" --content-type application/json --cache-control no-cache
