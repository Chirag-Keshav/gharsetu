# Deploying on free tiers (Vercel + Render + Neon)

This deploys the existing architecture unchanged:

```
Browser ──► Vercel (apps/web, Next.js) ──/api, /media rewrites──► Render (apps/api, NestJS) ──► Neon (PostgreSQL)
                                                                        │
                                                                        └──► S3-compatible bucket (uploads, photo variants)
```

The browser only ever talks to the Vercel domain. `apps/web/next.config.ts` proxies `/api/*` to
`API_INTERNAL_URL`, so session and CSRF cookies stay first-party. Server components call the API
directly through the same variable.

## What this deployment is (and is not)

- **It is a staging/demo environment.** The API refuses `NODE_ENV=production` until real SMS and
  payment adapters exist (only the console SMS and mock payment adapters are implemented, and real
  providers are paid). The Render service therefore runs with `NODE_ENV=development`, secure
  cookies on and the mock payment page available. The web app builds and runs in production mode.
- **Render's free web service sleeps** after about 15 minutes without traffic. The first request
  afterwards takes up to a minute, and the in-process jobs (booking expiry, payouts, outbox) only run
  while it is awake. While it sleeps, server-rendered pages fall back to their empty states.
- **Render's disk is temporary**, so `STORAGE_DRIVER=s3` is required. Local storage would lose every
  upload on the next deploy or restart.

## Sign-in on a demo deployment

Sign-in codes are sent through the console SMS adapter, which never writes the code to the logs, so
without a paid SMS provider nobody receives a real code. This deployment uses `OTP_TEST_MODE=true`
together with `OTP_TEST_PHONES`: the fixed code `123456` works **only** for the numbers listed there
(for example the demo admin, owner and guest you want to show). Every other number gets a random
code it never receives, so it can browse but not sign in. Keep the list short and remember that
anyone who knows a listed number can sign in as it.

Without `OTP_TEST_PHONES`, test mode accepts `123456` for every number, including the seeded demo
admin `+91 90000 00001`. Set `OTP_TEST_MODE=false` instead to make the deployment browse-only.

## Accounts you need (all free tiers)

| Service | Used for |
|---|---|
| GitHub | Source for Vercel and Render (repository `Chirag-Keshav/gharsetu`) |
| Neon | PostgreSQL, and Object Storage for uploads and public photo variants |
| Render | API web service |
| Vercel | Web app |

**Storage.** Neon Object Storage is S3-compatible, included on the Free plan (5 GB per project) and
available in Singapore, so it needs no extra account. Its Free plan has 5 GB a month of public
network transfer per project, shared with the database; photos served from the public bucket count
towards it. Any other S3-compatible store with presigned PUT uploads and a public-read bucket also
works with the existing `s3` driver (for example Cloudflare R2: 10 GB free and no egress fees, but
Cloudflare may ask for a payment method before enabling it).

## Environment variables

Secrets are never committed: `.env` and `.env.*.local` are ignored, `render.yaml` only names keys,
and values are entered in each dashboard.

### Render (API)

| Variable | Value | Notes |
|---|---|---|
| `NODE_VERSION` | `22` | In `render.yaml` |
| `NODE_ENV` | `development` | In `render.yaml`; see above |
| `COOKIE_SECURE` | `true` | In `render.yaml` |
| `WEB_ORIGIN` | `https://<your-app>.vercel.app` | Exact Vercel URL; also the only allowed CORS origin |
| `DATABASE_URL` | Neon **direct (unpooled)** connection string | The `DATABASE_URL_UNPOOLED` value from `neon env pull`; it serves both `prisma migrate deploy` and the long-running server |
| `OTP_TEST_MODE` | `true` | Set it only together with `OTP_TEST_PHONES`; see "Sign-in on a demo deployment" |
| `OTP_TEST_PHONES` | e.g. `9000000001,9000000010,9000000020` | The only numbers that can sign in with `123456` |
| `OTP_HMAC_SECRET`, `STORAGE_SIGNING_SECRET`, `IP_HASH_SALT`, `PAYMENT_WEBHOOK_SECRET` | generated | `generateValue: true` in `render.yaml` |
| `ACCESS_NOTES_KEY` | 32 random bytes, base64 | `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"` |
| `SMS_PROVIDER` / `PAYMENT_PROVIDER` | `console` / `mock` | In `render.yaml` |
| `STORAGE_DRIVER` | `s3` | In `render.yaml` |
| `S3_ENDPOINT` | Neon: `AWS_ENDPOINT_URL_S3` | The branch storage endpoint (R2: `https://<account-id>.r2.cloudflarestorage.com`) |
| `S3_REGION` | Neon: `AWS_REGION` | (R2: `auto`) |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Neon: `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | A credential with read and write on both buckets |
| `S3_PRIVATE_BUCKET`, `S3_PUBLIC_BUCKET` | bucket names | Private: uploads and originals. Public: listing photo variants only |
| `PUBLIC_MEDIA_BASE_URL` | optional for Neon | Leave empty for Neon: the driver then uses `<S3_ENDPOINT>/<S3_PUBLIC_BUCKET>`, which is Neon's public URL. (R2: the `r2.dev` URL; no trailing slash) |
| `S3_FORCE_PATH_STYLE` | `true` | In `render.yaml` |
| `QUEUE_DRIVER` / `JOBS_ENABLED` | `inprocess` / `true` | In `render.yaml`; no Redis needed |
| `AI_ENABLED` | `false` | In `render.yaml`; the Anthropic provider is paid |
| `PRODUCT_NAME`, `LEGAL_ENTITY_NAME`, `SUPPORT_EMAIL`, `SUPPORT_PHONE` | optional | Brand shown in messages and invoices |

`PORT` is set by Render; the API listens on it (falling back to `API_PORT` locally) on `0.0.0.0`.

### Vercel (web, Root Directory `apps/web`)

| Variable | Value | Environments |
|---|---|---|
| `API_INTERNAL_URL` | `https://<render-service>.onrender.com` | Production and Preview. Needed at **build** time (rewrites are compiled in) and at runtime |
| `NEXT_PUBLIC_PRODUCT_NAME`, `NEXT_PUBLIC_LEGAL_ENTITY_NAME`, `NEXT_PUBLIC_SUPPORT_EMAIL`, `NEXT_PUBLIC_SUPPORT_PHONE` | optional | Production and Preview; build time |

The web app never connects to the database and needs no secrets.

## Steps

1. **Neon database.** Create a project in the same region as the Render service (`render.yaml` uses
   `singapore`), then write its connection strings to an ignored file without touching your local
   `.env`: `neon link ... --no-env-pull` and `neon env pull --file .env.neon.local -e DATABASE_URL,DATABASE_URL_UNPOOLED`.
   Render's `build` runs the migrations; to apply them by hand, use the unpooled string:
   `DATABASE_URL=<unpooled> pnpm --filter @propcare/api exec prisma migrate deploy`. The migrations
   enable `btree_gist` and `pg_trgm`, which Neon supports.
2. **Storage.** With Neon: `neon buckets create <private-name>` and
   `neon buckets create <public-name> --access-level public_read` (the access level cannot be changed
   later), then a credential with read and write scope (`neon credentials --help`); `neon env pull`
   can write the `AWS_*` values. Buckets created by the Neon CLI get a default CORS rule that allows
   every origin; to restrict browser uploads to your site, replace it with a rule like the one below
   (`PutBucketCors`). With R2 or another store: create the same two buckets, make only the public one
   readable, create a token with read and write on both, and add this CORS rule to the **private**
   bucket so browsers can upload with presigned URLs:

   ```json
   [
     {
       "AllowedOrigins": ["https://<your-app>.vercel.app"],
       "AllowedMethods": ["PUT", "GET"],
       "AllowedHeaders": ["content-type"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```
3. **Render.** New → Blueprint → select the repository. Render reads `render.yaml`; fill in every
   `sync: false` value. The build runs `prisma migrate deploy`, which applies pending migrations and
   never resets or drops data. Note the service URL.
4. **Vercel.** New Project → import the repository → set **Root Directory** to `apps/web`.
   `apps/web/vercel.json` sets the install and build commands (the shared package is built first)
   and runs server functions in `sin1` (Singapore), next to the API and database. Vercel needs its
   GitHub app installed with access to the repository to build on push. Add `API_INTERNAL_URL`
   (and any `NEXT_PUBLIC_*` values) before the first build. Note the URL.
5. **Connect the two.** Set `WEB_ORIGIN` on Render to the Vercel URL, add that URL to the private
   bucket's CORS rule, and redeploy the API.
6. **Demo data (optional).** `pnpm db:seed` creates demo users, listings and photos. Run it once,
   locally, with `DATABASE_URL` and the `S3_*` variables pointing at the deployed services. It skips
   itself if data already exists. Never run `pnpm db:reset` against Neon.

## Continuous integration

`.github/workflows/ci.yml` runs on every pull request and on pushes to `main`: install with the
frozen lockfile, lint (with the brand check), typecheck, tests against a PostgreSQL 16 service, and
the production builds. Test secrets are generated per run; no repository secrets are needed. Vercel
and Render deploy from `main` through their own Git integrations.

## Checklist

- [ ] `https://<render-service>.onrender.com/api/v1/health/live` returns `{"status":"ok"}`
- [ ] `.../api/v1/health/ready` returns `{"status":"ok"}` (database reachable)
- [ ] The Vercel homepage lists stays (wait for the API to wake on the first visit)
- [ ] A stay page shows photos from the public bucket URL
- [ ] Sign-in works as decided above
- [ ] An owner can upload a photo or document (presigned PUT to the private bucket succeeds)
- [ ] No `.env` file or secret value is in the repository

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| `ERR_PNPM_OUTDATED_LOCKFILE` | A `package.json` changed without the lockfile. Run `pnpm install` and commit `pnpm-lock.yaml` |
| `Cannot find type definition file for 'node'` while building `@propcare/shared` | The flat layout from `.npmrc` (`node-linker=hoisted`) is missing |
| `corepack: command not found` or a pnpm version error on Render | Replace `corepack enable &&` with `npm install -g pnpm@10.5.2 &&` in the build command |
| `Invalid environment configuration` at API start | A required variable is missing or invalid; the message names it. `NODE_ENV=production` is rejected on purpose |
| Prisma `P1001` (can't reach database) | Wrong `DATABASE_URL`, or the Neon compute is waking; retry the deploy |
| Prisma `P3009` (failed migration) | Inspect with `prisma migrate status`; fix forward with a new migration. Do not reset the database |
| Homepage empty on first load | The Render service was asleep; reload after a minute |
| Sign-in or other changes fail with `CSRF_INVALID` | Requests must go through the Vercel domain (`/api/...`), not straight to Render, so the CSRF cookie and header match |
| Uploads fail with a CORS error | The private bucket's CORS rule is missing the exact Vercel origin |
| Uploads fail with a checksum or signature error | The S3 client must not add default checksums to presigned uploads; `apps/api/src/adapters/storage.ts` sets `requestChecksumCalculation: 'WHEN_REQUIRED'` |
| Photos 404 | `PUBLIC_MEDIA_BASE_URL` does not match the public bucket's URL, or the bucket is not public |
