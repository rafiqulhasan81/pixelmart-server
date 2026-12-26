# AGENTS.md

## Project

- Express 5 API server (Node ESM, `"type": "module"`) for PixelMart, a digital-products marketplace. MongoDB (native driver) + Better Auth (mongo adapter) + Supabase Storage + SSLCommerz payments.
- Real entrypoint: `src/server.js` (what `npm start` / `npm run dev` run). Root `index.js` is a separate serverless-style entry (connects DB at import time, exports the app) — do not confuse the two.

## Commands

- `npm run dev` — start with `node --watch src/server.js` (port from `.env` `PORT`, default 5000).
- `npm start` — plain production start.
- `node scripts/create-first-admin.js` — one-off: promotes an existing buyer to admin using `.env` `ADMIN_EMAIL`; requires `MONGODB_URI` + `ADMIN_EMAIL`, and the account must already exist with role `buyer`.
- Install with `npm ci` (lockfile is committed).
- **There are no tests, lint, format, or typecheck scripts, and no CI.** Verification = boot the server and hit the routes.

## Environment

- `.env` is required and gitignored. It is loaded by `dotenv.config()` inside `src/config/env.js`, which almost everything imports transitively; standalone scripts must load it themselves (`import "dotenv/config"`).
- Vars: `PORT`, `MONGODB_URI`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SUPABASE_BUCKET_NAME`, `SUPABASE_IMAGE_BUCKET_NAME`, `ADMIN_EMAIL`, `SSLCOMMERZ_STORE_ID`, `SSLCOMMERZ_STORE_PASSWORD`, `FRONTEND_URL`, `BACKEND_URL`.
- Gotcha: the payments module reads `SSLCOMMERZ_*`, `FRONTEND_URL`, `BACKEND_URL` directly from `process.env` — they are not declared in `src/config/env.js`. Add new vars where they're actually read.

## Architecture

- Every router must be mounted in `src/app/app.js`; that file is the single wiring point for the API surface.
- Module layout: `src/modules/<name>/<name>.routes.js` → `.controller.js` → `.service.js`. Services call `getDB()` from `src/config/database.js`.
- Collections: `user` (singular, Better Auth), `products`, `orders`, `reviews`, `sellerApplications`. A unique index on `reviews (buyerId, productId)` is created at startup.
- Auth: Better Auth is mounted at `/api/auth/*splat` (Express 5 splat syntax) and **must stay before** the `express.json()` / `urlencoded` body parsers.
- Role guards: `verifyToken` resolves the Better Auth session into `req.user` and must run before `verifySeller` / `verifyAdmin` / `verifyBuyer`, which only check `req.user.role`. Roles: `buyer` (default), `seller`, `admin`.
- CORS: two hardcoded origin lists — `allowedOrigins` in `src/app/app.js` **and** `trustedOrigins` in `src/config/auth.js`. Update both when adding an origin (currently `http://localhost:3000` + `https://pixelmart-sooty.vercel.app`).
- Error handling: there is **no global error-handling middleware**. Most controllers catch and map errors to JSON themselves; some (reviews) call `next(error)`, which falls through to Express's default HTML error response. If you add a global handler, register it in `src/app/app.js`.
- Uploads: multer `memoryStorage` → Supabase Storage (50MB max file, ≤6 images per product; file types limited to pdf/zip/docx/psd).
- ⚠ `src/config/s3.js` is dead code — it imports `@aws-sdk/client-s3`, which is **not installed**, so importing it crashes the server. Real storage path is Supabase (`src/config/supabase.js`).
- Payments: SSLCommerz sandbox; callback routes `/api/payments/{success,fail,cancel,ipn}` redirect to `FRONTEND_URL`.

## Conventions

- JSON response shape: `{ success: boolean, message?, ...data }` with explicit HTTP status codes.
- Comments and some user-facing messages are written in Bengali (mixed with English) — match the surrounding style rather than "fixing" it.
- Keep `.env` and `node_modules/` untracked.
