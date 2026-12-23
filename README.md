# Solana Kitchen & Table — Interactive 3D Restaurant Reservation System (MVP)

A production-conscious restaurant reservation web application featuring a modular **interactive 3D restaurant floor plan**, a synchronized **2D Map & List fallback**, **server-side transactional double-booking prevention**, and a **protected staff admin dashboard**.

## Tech Stack
- **Frontend:** TanStack Start (React 19, TanStack Router, TanStack Query, strict TypeScript)
- **Styling & UI Primitives:** Tailwind CSS v4 + Base UI (`@base-ui/react` for accessible Dialog, AlertDialog, Select, Checkbox, Switch, Tabs, and Tooltip)
- **Backend & Database:** Convex (real-time reactive queries, ACID serializable mutations, Web Crypto session auth)
- **3D Visualization:** React Three Fiber (`@react-three/fiber`, `@react-three/drei`, `three`) — lazy-loaded client-side only with automatic WebGL fallback
- **Testing:** Vitest + `convex-test`

---

## Quick Start (Local Development)

### 1. Install dependencies
```bash
bun install
```

### 2. Initialize Convex backend
Run Convex in one terminal to create/connect your dev deployment and generate `.env.local` (`VITE_CONVEX_URL`):
```bash
bun run dev:convex
```

### 3. Start the TanStack Start frontend
In a second terminal:
```bash
bun run dev
```
Open `http://localhost:3000`.

### 4. First-Time Admin Setup & Starter 3D Floor Plan
1. Navigate to `http://localhost:3000/admin/login`.
2. When zero staff accounts exist, the **Initial Admin Setup** form appears automatically.
3. Create your first admin account and leave **"Load starter 3D floor plan (11 tables)"** checked to populate tables across Window, Main Dining, Patio, and Private zones.
4. Once the first admin is created, public setup locks permanently. Additional staff accounts can be created by admins via `api.auth.createStaffUser`.

---

## Running Verification & Concurrency Tests

```bash
# Run server-side overlap, concurrency, RBAC, and privacy test suite
bun run test

# Run strict TypeScript check across frontend, Convex backend, and tests
bun run typecheck

# Run production SSR + client bundle build
bun run build
```

### What `tests/reservations.concurrency.test.ts` Verifies
- **5-way simultaneous booking race** on the exact same table and time slot (strictly 1 succeeds, 4 fail with `TABLE_UNAVAILABLE`).
- **Concurrent bookings on different tables** for the same slot both succeed.
- **Full overlap matrix** (`existing_start < requested_end && existing_end > requested_start`), including allowing adjacent back-to-back slots (`existing_end === requested_start`).
- **Status lifecycle & table release**: cancelling or rejecting immediately frees the table; terminal states (`cancelled`, `rejected`, `completed`, `no-show`) cannot be resurrected.
- **Server-side validation & RA 10173 privacy**: rejects missing privacy consent, capacity violations, and inactive tables; verifies public availability queries strip all customer PII.
- **RBAC & brute-force lockout**: blocks unauthenticated admin calls, separates `admin` vs `staff` privileges, and locks out repeated failed logins.

---

## Security & Philippine Data Privacy Act (RA 10173) Measures
- **Strict Public vs. Admin Boundary:** Public queries (`tables:getAvailabilityForSlot`) return only geometric table metadata and computed availability status—zero customer names, contact numbers, emails, or reservation records are exposed publicly.
- **Explicit Consent & Data Minimization:** Online reservations collect only essential booking fields (email optional by default) and require explicit acknowledgement of the RA 10173 Data Privacy Notice, recording `privacyConsentAt` server-side.
- **Protected Staff Operations:** Every admin query and mutation verifies a SHA-256 hashed session token against the Convex `sessions` table and checks active user status and role (`staff` vs `admin`). Passwords are stored using PBKDF2-HMAC-SHA256 (100,000 iterations, random 16-byte salt) with constant-time verification and login brute-force lockout.
- **Backend as Final Authority:** All availability, capacity, operating-hour, and timezone (`Asia/Manila`) checks execute inside the same Convex mutation that inserts the reservation.

---

## Production Deployment Preparation

### 1. Deploy Convex Production Backend
```bash
bunx convex deploy
```
Copy your production Convex URL (`https://<your-prod-deployment>.convex.cloud`).

### 2. Deploy TanStack Start Frontend
Configure your hosting provider (Vercel, Netlify, Cloudflare Workers, or Node SSR host):
- **Build Command:** `bun run build`
- **Environment Variable:**
  - `VITE_CONVEX_URL=https://<your-prod-deployment>.convex.cloud`

### 3. Bootstrap Production Admin & Floor Plan
Visit `https://<your-domain>/admin/login` once immediately after deployment to create the initial administrator account (which permanently disables the setup screen) and configure or seed your restaurant tables.
