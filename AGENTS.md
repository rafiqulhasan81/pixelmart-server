# AGENTS.md

## Project

- Express 5 API server (Node ESM, `"type": "module"`) for PixelMart, a digital-products marketplace. MongoDB (native driver) + JWT verification via `jose`/JWKS + Supabase Storage + SSLCommerz payments. Authentication itself (Better Auth) lives in the Next.js frontend (`../pixelmart`).
- Real entrypoint: `src/server.js` (what `npm start` / `npm run dev` run). Root `index.js` is a separate serverless-style entry (connects DB at import time, exports the app) — do not confuse the two.

## Commands

- `npm run dev` — start with `node --watch src/server.js` (port from `.env` `PORT`, default 5000).
- `npm start` — plain production start.
- `node scripts/create-first-admin.js` — one-off: promotes an existing buyer to admin using `.env` `ADMIN_EMAIL`; requires `MONGODB_URI` + `ADMIN_EMAIL`, and the account must already exist with role `buyer`.
- Install with `npm ci` (lockfile is committed).
- **There are no tests, lint, format, or typecheck scripts, and no CI.** Verification = boot the server and hit the routes.

## Environment

- `.env` is required and gitignored. It is loaded by `dotenv.config()` inside `src/config/env.js`, which almost everything imports transitively; standalone scripts must load it themselves (`import "dotenv/config"`).
- Vars: `PORT`, `MONGODB_URI`, `FRONTEND_URL` (the Next.js app origin; also used as the JWKS base), `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_BUCKET_NAME`, `SUPABASE_IMAGE_BUCKET_NAME`, `ADMIN_EMAIL`, `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, `BACKEND_URL`.
- AI recommendations (`src/modules/recommendations/`): `AI_API_KEY` (or `OPENAI_API_KEY`), `AI_API_URL` (OpenAI-compatible base URL, default `https://api.openai.com/v1`), `AI_MODEL` (default `gpt-4o-mini`), optional `AI_TIMEOUT_MS` (5000–60000, default 25000). These are read through `src/config/env.js` and must stay backend-only. Without a key, `/api/recommendations` still responds using the local keyword-scoring fallback (`source: "fallback"`).
- Gotcha: the payments module reads `SSLCOMMERZ_*`, `FRONTEND_URL`, `BACKEND_URL` directly from `process.env` — they are not declared in `src/config/env.js`. `FRONTEND_URL` is also declared in `src/config/env.js` for `verifyToken`; add new vars where they're actually read.

## Architecture

- Every router must be mounted in `src/app/app.js`; that file is the single wiring point for the API surface.
- Module layout: `src/modules/<name>/<name>.routes.js` → `.controller.js` → `.service.js`. Services call `getDB()` from `src/config/database.js`.
- Collections: `user` (singular, Better Auth), `products`, `orders`, `reviews`, `sellerApplications`. A unique index on `reviews (buyerId, productId)` is created at startup.
- Auth: there is **no Better Auth server on the backend**. Better Auth runs in the Next.js frontend (`../pixelmart`, `/api/auth/*`) and issues JWTs via its `jwt()` plugin. `verifyToken` verifies each `Authorization: Bearer <token>` with `jose` against `createRemoteJWKSet(new URL(`${FRONTEND_URL}/api/auth/jwks`))`; the frontend must be running/reachable for verification to succeed.
- Role guards: `verifyToken` upserts/loads the user by `payload.email` in the `user` collection (DB is the source of truth for role), then sets `req.user = { id (Mongo `_id` as string), email, name, role }`. It must run before `verifySeller` / `verifyAdmin` / `verifyBuyer`, which only check `req.user.role`. Roles: `buyer` (default), `seller`, `admin`.
- CORS: `allowedOrigins` in `src/app/app.js` **and** `trustedOrigins` in the frontend's `src/lib/auth.ts`. Update both when adding an origin (currently `http://localhost:3000` + production Vercel origins).
- Error handling: there is **no global error-handling middleware**. Most controllers catch and map errors to JSON themselves; some (reviews) call `next(error)`, which falls through to Express's default HTML error response. If you add a global handler, register it in `src/app/app.js`.
- Uploads: multer `memoryStorage` → Supabase Storage (50MB max file, ≤6 images per product; file types limited to pdf/zip/docx/psd).
- ⚠ `src/config/s3.js` is dead code — it imports `@aws-sdk/client-s3`, which is **not installed**, so importing it crashes the server. Real storage path is Supabase (`src/config/supabase.js`).
- Payments: SSLCommerz sandbox; callback routes `/api/payments/{success,fail,cancel,ipn}` redirect to `FRONTEND_URL`.

## Conventions

- JSON response shape: `{ success: boolean, message?, ...data }` with explicit HTTP status codes.
- Comments and some user-facing messages are written in Bengali (mixed with English) — match the surrounding style rather than "fixing" it.
- Keep `.env` and `node_modules/` untracked.
