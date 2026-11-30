# LendLoop

> **Borrow what you need. Lend what you don't.**

LendLoop is a neighborhood tool-lending board built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Clerk**, **Convex**, and **n8n**. Neighbors can browse available tools publicly (without exposing any owner details), sign in to list tools or request borrow dates, manage approvals and returns, and automate request notifications and daily overdue reminders securely via HMAC-signed n8n workflows.

---

## Features

- **Public Board (Unauthenticated):** Displays the LendLoop brand, tagline, Clerk sign-in CTA (`"Sign in to lend or borrow"`), and a read-only list of available tools exposing **only `name` and `category`** (zero owner PII).
- **Authenticated Neighborhood Workspace:**
  - List tools with `name`, `category` (`power tools`, `garden`, `kitchen`, `camping`, `other`), `condition`, and `shortDescription`.
  - Request to borrow available tools for a `startDate`–`endDate` range with overlap protection.
  - Tool owners approve or decline incoming requests and mark approved loans as returned.
  - Views: **All Tools** (availability badge + category filter + available-only toggle), **My Listings**, **My Requests**, **Incoming Requests**, and **Admin** (for `admin` users).
  - **Recent Automation Activity:** Every loan displays recent automated events (e.g., `"Request notification sent · 2m ago"`, `"Overdue reminder sent · 1 day ago"`).
- **Server-Enforced Role-Based Access Control (RBAC):**
  - `user` (default): can create/edit/delete only their own listings, and act only on requests involving their own tools or borrowing.
  - `admin`: can remove any listing, view all loans across all users, and toggle a lender's **Trusted Lender** badge.
- **Automated n8n Workflows (`n8n/workflows/`):**
  - `request-notification.json`: Webhook triggered by Convex actions on request creation and status changes.
  - `overdue-reminders.json`: Daily 09:00 schedule polling `GET /api/overdue-loans`, dispatching reminders, and posting idempotent acknowledgments to `POST /api/reminders/ack`.
  - `error-handler.json`: Dedicated Error Workflow attached to the other workflows so failed executions are logged visibly and alerted.

---

## 1. Local Setup & Environment Variables

### Prerequisites

- Node.js 20+ (tested on Node 24)
- Docker & Docker Compose (for self-hosted n8n)
- A [Clerk](https://clerk.com) application
- A [Convex](https://convex.dev) project

### Step 1: Install dependencies & copy env template

```bash
npm install
cp .env.example .env.local
cp .env.example .env
```

Generate a strong shared webhook secret (32-byte hex) to use for `LENDLOOP_WEBHOOK_SECRET` in both `.env` (for n8n) and Convex deployment env vars:

```bash
openssl rand -hex 32
```

### Step 2: Configure Clerk + Convex JWT integration

1. In the **Clerk Dashboard**, create a JWT Template named **`convex`** (Clerk provides a built-in Convex template).
2. Copy your Clerk Issuer URL (e.g., `https://your-clerk-domain.clerk.accounts.dev`).
3. Put your Clerk publishable and secret keys in `.env.local`:
   - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
   - `CLERK_SECRET_KEY`

### Step 3: Start Convex & set Convex environment variables

Run Convex dev to link or create your deployment (this populates `CONVEX_DEPLOYMENT` and `NEXT_PUBLIC_CONVEX_URL` in `.env.local` and keeps `convex/_generated/` in sync; you can also run `npx convex codegen` once linked):

```bash
npx convex dev
```

In a second terminal, set the required server-side environment variables on your Convex deployment:

```bash
npx convex env set CLERK_JWT_ISSUER_DOMAIN "https://your-clerk-domain.clerk.accounts.dev"
npx convex env set LENDLOOP_WEBHOOK_SECRET "<your-32-byte-hex-secret>"
npx convex env set N8N_REQUEST_WEBHOOK_URL "http://localhost:5678/webhook/lendloop-request"

# Optional: comma-separated Clerk user IDs promoted to admin on sign-in
npx convex env set ADMIN_CLERK_IDS "user_xxxxxxxxxxxxxxxxx"
```

> **Note on `N8N_REQUEST_WEBHOOK_URL`:** Convex actions run in Convex's cloud runtime, so for Convex cloud to reach a local Docker n8n instance, expose port `5678` via a tunnel (e.g., `ngrok http 5678` or Cloudflare Tunnel) and set `N8N_REQUEST_WEBHOOK_URL=https://<your-tunnel>/webhook/lendloop-request`. If you run a local Convex backend or leave it unset, mutations still succeed and log a warning cleanly.

You can also promote an existing user to `admin` anytime via the internal-only Convex mutation (never exposed to browser clients):

```bash
npx convex run users:setRoleInternal '{"clerkId":"user_xxx","role":"admin"}'
```

### Step 4: Start Next.js

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000).

### Step 5: Start n8n via Docker Compose & import workflows

Ensure `.env` has `LENDLOOP_WEBHOOK_SECRET`, `CONVEX_HTTP_URL` (your `.convex.site` URL, **not** `.convex.cloud`), and `NOTIFICATION_WEBHOOK_URL` (defaults to `http://host.docker.internal:3000/api/automation-sink`, a built-in local mock sink route that logs notifications to Next.js stdout):

```bash
docker compose up -d
```

Import and publish the three workflows into n8n (either via the n8n UI at [http://localhost:5678](http://localhost:5678) from `n8n/workflows/`, or via CLI inside the container):

```bash
docker compose exec n8n n8n import:workflow --separate --input=/home/node/workflows
docker compose exec n8n n8n publish:workflow --id=lendloop-error-handler
docker compose exec n8n n8n publish:workflow --id=lendloop-request-notification
docker compose exec n8n n8n publish:workflow --id=lendloop-overdue-reminders
docker compose restart n8n
```

Open [http://localhost:5678](http://localhost:5678), verify that **LendLoop Error Handler**, **LendLoop Request Notification**, and **LendLoop Daily Overdue Reminders** are active, and check that `LendLoop Error Handler` is selected as the Error Workflow in the settings of the two operational workflows.

### Environment Variable Reference

| Variable | Where Used | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Next.js (`.env.local`) | Clerk client SDK initialization |
| `CLERK_SECRET_KEY` | Next.js (`.env.local`) | Clerk server middleware (`src/proxy.ts`) |
| `NEXT_PUBLIC_CONVEX_URL` | Next.js (`.env.local`) | Convex React client endpoint (`.convex.cloud`) |
| `CONVEX_DEPLOYMENT` | Convex CLI (`.env.local`) | Target Convex deployment identifier |
| `CLERK_JWT_ISSUER_DOMAIN` | Convex Env | Validates Clerk JWTs in `convex/auth.config.ts` |
| `ADMIN_CLERK_IDS` | Convex Env (optional) | Comma-separated Clerk user IDs auto-assigned `admin` role |
| `LENDLOOP_WEBHOOK_SECRET` | Convex Env + Docker `.env` | Shared HMAC-SHA256 secret for bi-directional webhook signing |
| `N8N_REQUEST_WEBHOOK_URL` | Convex Env | Inbound webhook URL for `request-notification.json` |
| `CONVEX_HTTP_URL` | Docker `.env` (n8n) | Convex HTTP Actions base URL (`.convex.site`) |
| `NOTIFICATION_WEBHOOK_URL` | Docker `.env` (n8n) | Target notification webhook (Slack/Discord or `/api/automation-sink`) |
| `ERROR_ALERT_WEBHOOK_URL` | Docker `.env` (n8n) | Target alert webhook for `error-handler.json` |

---

## 2. Architecture Overview & Data Flow

```text
+-------------------+         Clerk JWT          +-----------------------+
|  Next.js 16 UI    | -------------------------> |  Convex Backend       |
|  (App Router)     | <------------------------- |  - queries/mutations  |
|  - PublicBoard    |    Reactive Subscriptions  |  - RBAC guards        |
|  - Dashboard      |                            |  - internalActions    |
|  - AdminPanel     |                            |  - HTTP Router        |
+-------------------+                            +-----------------------+
         ^                                           |               ^
         | (optional local mock sink)                | HMAC POST     | HMAC GET / POST
         | POST /api/automation-sink                 v               |
+------------------------------------------------------------------------+
|  Self-Hosted n8n (Docker Compose)                                      |
|  1. request-notification.json  -> verifies HMAC -> notifies sink       |
|  2. overdue-reminders.json     -> GET /api/overdue-loans               |
|                                -> sends reminder -> POST /reminders/ack|
|  3. error-handler.json         -> catches workflow failures & logs     |
+------------------------------------------------------------------------+
```

### Key Flows

1. **Public Read-Only View:** Unauthenticated visitors query `api.tools.listPublicTools`, which filters to `isAvailable === true` and maps each row strictly to `{ _id, name, category }`.
2. **Borrow & Return Lifecycle:**
   - Borrower submits `api.loans.requestBorrow` (`status: "pending"`).
   - Mutation validates dates and availability, inserts the loan, and schedules `internal.notifications.dispatchRequestEvent` (`request_created`).
   - Owner approves/declines via `api.loans.respondToRequest`; approving marks `tool.isAvailable = false`.
   - Owner marks returned via `api.loans.markReturned`; sets `loan.status = "returned"` and `tool.isAvailable = true`.
   - Each transition triggers `dispatchRequestEvent` (with up to 3 retries) and appends an entry to `automationActivities`.
3. **Daily Overdue Reminders:**
   - n8n `overdue-reminders.json` triggers daily at 09:00 UTC, signs a `GET` request to `/api/overdue-loans`, sends a reminder per returned overdue loan, and signs a `POST` ack to `/api/reminders/ack` with `idempotencyKey = "${loanId}:${todayDate}"`.
   - Convex stores the acknowledgment in `automationActivities` and updates `loan.lastReminderAt` / `loan.lastReminderDate`, surfacing `"Overdue reminder sent"` in the UI.

---

## 3. Security, RBAC, HMAC, Idempotency & Data Minimization

- **Server-Side RBAC (Never UI-Only):**
  - Every authenticated query and mutation calls `requireCurrentUser(ctx)` (`convex/lib/auth.ts`), which verifies `ctx.auth.getUserIdentity()` from Clerk and loads the server-side `users` row.
  - Ownership checks (`tool.ownerId === user._id`, `loan.ownerId === user._id`) are enforced inside Convex mutations (`updateTool`, `deleteTool`, `respondToRequest`, `markReturned`).
  - Admin capabilities (`admin.listAllLoans`, `admin.listUsers`, `admin.toggleTrustedLender`, and cross-user `tools.deleteTool`) call `requireAdminUser(ctx)` and verify `user.role === "admin"`.
  - Role escalation from client mutations does not exist: roles are only assigned via `ADMIN_CLERK_IDS` or the internal-only `users:setRoleInternal` CLI mutation.
- **Data Minimization:**
  - `tools.listPublicTools` returns only `_id`, `name`, `category`—zero owner IDs, names, emails, or descriptions.
  - Outbound webhook payloads (`dispatchRequestEvent`) and `/api/overdue-loans` expose only minimal operational fields (`loanId`, `toolName`, `category`, `startDate`, `endDate`, `status`, first name only)—never email addresses, Clerk IDs, or full user records.
- **Bi-Directional HMAC-SHA256 & Constant-Time Comparison:**
  - Both outbound (`convex/notifications.ts`) and inbound (`convex/http.ts`) requests use `X-LendLoop-Timestamp` (Unix seconds) and `X-LendLoop-Signature` (`sha256=<hex>`), signing `${timestamp}.${METHOD}:${rawBody}` (`convex/hmac.ts`).
  - Both Convex (Web Crypto `crypto.subtle` + constant-time byte XOR loop `constantTimeEqualBytes`) and n8n (`crypto.createHmac` + `crypto.timingSafeEqual`) reject missing/malformed headers, invalid signatures, and timestamps older/newer than ±300 seconds (replay protection).
- **Idempotency & Retries:**
  - `POST /api/reminders/ack` checks `automationActivities.by_idempotencyKey` (`${loanId}:${YYYY-MM-DD}`) before inserting or updating `loans`, returning `{ ok: true, deduplicated: true }` on retries.
  - `GET /api/overdue-loans` also skips loans already reminded on `todayDate`.
  - Outbound Convex webhook delivery retries up to 3 times with backoff, and all n8n HTTP Request nodes configure `retryOnFail: true` (`maxTries: 3`, `waitBetweenTries: 2000`).
- **Secrets Hygiene:** Zero secrets are committed in `.env.example`, `docker-compose.yml`, or `n8n/workflows/*.json`; `.gitignore` excludes `.env`, `.env.*` (except `!.env.example`), and `n8n_data/`.

---

## 4. What I Would Change for Production

1. **Zero-Downtime Webhook Key Rotation:** Support dual active secrets (`LENDLOOP_WEBHOOK_SECRET_CURRENT` and `LENDLOOP_WEBHOOK_SECRET_PREVIOUS`) during verification windows so secrets can be rotated cleanly without dropping in-flight n8n retries.
2. **Rate Limiting & Abuse Protection:** Add per-user and per-IP rate limits (e.g., via Convex rate-limiter component or edge WAF/Upstash on Next.js & `/api/*` HTTP routes) to protect borrow request creation and webhook endpoints from floods.
3. **Immutable Audit Logs:** Record an append-only `auditLogs` table for sensitive actions (admin listing removals, `trustedLender` badge changes, role updates, failed HMAC verifications) with actor ID, target ID, timestamp, and reason.
4. **Dead-Letter Queue (DLQ) & Automated Replay:** Persist failed webhook deliveries (`notification_failed`) into a dedicated DLQ table with retry count, next-attempt backoff timestamp, and a scheduled Convex cron/n8n replay job plus operator alert thresholds.
5. **Observability & Alerting:** Emit structured OpenTelemetry/JSON logs with correlation IDs (`loanId`, `executionId`), monitor n8n queue/execution latency and error rates in Prometheus/Grafana or Sentry, and wire `error-handler.json` + Convex failure hooks to PagerDuty/Slack on-call channels.
6. **Transactional Email / Push Delivery:** Replace the local `/api/automation-sink` mock receiver with a verified transactional provider (Resend/Postmark/Twilio) using user-opted-in contact preferences while keeping PII isolated from general workflow logs.
