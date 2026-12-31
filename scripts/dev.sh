#!/bin/sh
set -eu

# Cloudflare reads either of these files instead of process secrets.
for file in .dev.vars.development .dev.vars; do
  if [ -e "$file" ]; then
    echo "Move apps/web/$file outside the checkout so Cloudflare can use the 1Password development key." >&2
    exit 1
  fi
done

unset BETTER_AUTH_SECRET
vp run db:migrate:local
export BETTER_AUTH_SECRET=op://prive-admin/prive-admin-cloudflare-dev/better-auth/BETTER_AUTH_SECRET
exec op run -- cf dev
