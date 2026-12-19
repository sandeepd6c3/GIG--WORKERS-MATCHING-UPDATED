# GigMatch AI — production foundation

Based on GitHub commit bc20ba203ec933c495ad973add3b88e1b8bc5a03 of GIG--WORKERS-MATCHING-UPDATED. This is a hardened candidate, **not a verified live production release**.

## Local setup
1. Use Node.js 22+ and a MongoDB Atlas replica-set deployment. Transactions require a replica set. Make a separate test database first. Do not reuse disclosed database passwords.
2. Copy `server/.env.example` to `server/.env` and `client/.env.example` to `client/.env`. Generate separate secrets locally with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Fill Mongo URI and JWT secret. Set the same Google web client ID on both sides; authorize the Vite origin and later the HTTPS deployment origin.
3. `npm ci` in the root, `npm ci --prefix server`, `npm ci --prefix client`.
4. `npm --prefix server run seed` creates real service category records without deleting existing data. For initial admin bootstrap set ADMIN_EMAIL and ADMIN_PASSWORD locally, run `npm --prefix server run seed:admin`, then remove the password from config. No seeded demo admins.
5. `npm run dev`. Vite proxies /api to Express; Mongo is required to start. A disconnected database returns 503 rather than fabricated data.
6. Configure Resend/SMTP and an approved MSG91/Twilio template for real OTP delivery; missing credentials fail safely. Google login is separate from SMS/email OTP.
7. Configure Razorpay test keys and webhook secret, verify captured payments and reconcile pending orders before enabling live mode. Paid bookings are **not** proof of worker payouts.
8. Set VERIFICATION_ENCRYPTION_KEY before accepting worker documents. Restrict administrator access, review only genuine documents, configure operational controls, and establish a privacy policy/retention review before accepting real identity documents.
9. `npm --prefix server test`, `npm --prefix server run test:integration`, `npm run build:client`. CI executes these on a fresh environment.

## Deploy
A Dockerfile builds the existing React app and serves the SPA + Express API from one process on port 5000. Build with the public Google client ID:
```sh
docker build --build-arg VITE_GOOGLE_CLIENT_ID=YOUR_PUBLIC_CLIENT_ID -t gigmatch .
docker run --env-file server/.env -p 5000:5000 gigmatch
```
Use an HTTPS reverse proxy and set CLIENT_URL to the actual HTTPS origin, NODE_ENV=production, and TRUST_PROXY_HOPS to the exact trusted proxy count. Supply secrets through your hosting service, not Docker build args. Cookies are HttpOnly and Secure in production. Do not deploy the static Vite bundle alone without routing /api to the Express application. Test the Google and Razorpay popup behavior with the production CSP.

## Migration and release gates
- Existing legacy password users can still sign in. Public password signup is disabled. New users use OTP or Google; OTP login accepts only previously verified contacts. Legacy contact verification, explicit account linking, password recovery and admin MFA require additional implementation. Existing long-lived JWTs are deliberately invalidated. Google accounts with colliding email require deliberate linking, not auto-merge.
- Clean old duplicate OTP challenges/reviews and inspect demo accounts/worker verification flags before creating new unique indexes. Startup does not delete or mutate existing data; use a backup and test migration. Existing historical accepted bookings need reservation-slot backfill before taking new bookings.
- Refresh tokens are hashed, rotated atomically and expire seven days after sign-in; access tokens are 15 minutes. Logout revokes the session. Multiple tabs may need coordinated refresh to avoid an occasional sign-in prompt. Session replay rejection is implemented; family-wide replay revocation and Google nonce binding are future hardening work.
- Booking price comes from the worker rate and duration; role-specific transitions and unique half-hour reservations protect future scheduling. Date/time is India time. Reviews require completed, owned bookings.
- Worker KYC evidence is encrypted in MongoDB and accessible through authenticated admin downloads. Documents are removed after review or expiry. Manual review, malware scanning, admin audit events, key rotation, compliance and retention policies must be assessed before collecting real documents.
- Admin fees, payouts/refunds, analytics, password recovery, and notification delivery beyond in-app polling are not fully implemented. Do not promise bank payouts or full production readiness. Configure shared rate limits before scaling beyond a single instance.
- Matching uses deterministic weighted ranking, not a generative AI model, geospatial distance, or a future schedule check. It returns real eligible worker data only; 500-candidate cap needs indexing/pagination/geospatial design before large-scale usage.
- Payment provider integration checks captured amount, currency, order and signature. Ambiguous order creation is deliberately locked pending reconciliation; operational tooling and test-mode E2E, webhook replay and refund handling are release gates.
- Local unit and HTTP failure-path suite passes; isolated MongoDB replica-set integration must be run in an environment permitting mongod startup. Real Google, OTP and payment provider testing remains pending until configured. No existing live user records or payment accounts were altered.

## Verification checkpoint
- Backend unit / HTTP failure-path tests: 13 passed, 0 failed (Node 24, updated Express 5 and Mongoose 9).
- Frontend production build: passed, Vite 6.4.3; entry JavaScript approximately 272 KB uncompressed / 91 KB gzip, lazy-loaded routes.
- Production dependency audit (npm audit --omit=dev): 0 reported vulnerabilities for server and client at audit time. This is not a security certification.
- MongoDB-backed integration test: attempted, 0 passed / 1 failed at local mongod process startup (environment permission restriction, exit code 100); no database-backed workflow was verified. Run in CI or set MONGO_TEST_URI to a dedicated test replica set with permissions to create/drop an isolated random test database. Do not point it at the production deployment.
- Live OTP delivery, Google sign-in, provider payments, browser E2E and production deployment: not verified.
- The existing frontend design was preserved. No actual external provider credentials or live customer data were used in this checkpoint.

## GitHub CI checkpoint
The initial production-hardening checkpoint (commit 991af37) passed GitHub Actions on Node 22, including the isolated MongoDB replica-set integration test and React build. See Pull Request #1 and its checks for the latest result; do not infer that live provider or Atlas testing has passed.

The expanded integration suite exercises actual database-backed OTP signup/login, single-use consumption, resend cooldown, incorrect-attempt exhaustion, expiry, delivery failure, worker eligibility, cross-account authorization and concurrent-slot conflict, plus payment ownership, order idempotency, signature verification and captured-status enforcement. The email, SMS and payment provider responses are explicitly stubbed in the test process; they are not demonstrations of actual provider delivery or actual charges.

## Atlas staging checkpoint (20 December 2026 IST)
The existing free Atlas Cluster0 in the Gig match ai project was resumed. A separate empty `gigmatch_staging.categories` collection and a staging-specific SCRAM account `gigmatch_staging_app` with `readWrite` on that database and access limited to Cluster0 were created. The prior exposed database-admin password rotation was submitted. The existing `gigmatch` database and its seven collections were left untouched. No credentials are stored in Git; install a fresh staging credential directly in the chosen backend host's secret configuration before running the app.

An existing all-IP network access entry was observed; restrict the allowlist to the intended backend's egress addresses before production and review storage/backups. Do not add or widen network access to make a test pass.

Set `MONGO_STAGING_URI` on the approved staging host to an authenticated Atlas SRV connection string explicitly naming `gigmatch_staging` and run `npm --prefix server run check:staging`. This separately checks ping, read/write and a committed transaction in a randomly named temporary collection and cleans up only that collection. It rejects the original database, a missing database name, non-Atlas hostnames and unauthenticated URIs. It never uses the application MONGO_URI or drops a database. The local workspace cannot resolve/connect to the Atlas host, so the live driver check has not yet passed. The actual application should use its staging-scoped URI as MONGO_URI only after verification.
