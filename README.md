# NYULI Foods — Web Platform & Trade Portals

Next.js 16 (App Router) storefront, 4-tier Buyer Portal (`/portal/*`), and Operations Admin Portal (`/admin/*`) for **NYULI Foods**.

## Tech Stack

* **Framework**: Next.js 16 (App Router, Turbopack), React 19, TypeScript (strict)
* **Styling**: Tailwind CSS 4 (`app/globals.css`), `lucide-react`
* **State & Data**: Zustand 5 (`lib/store.ts`) + typed FastAPI client (`lib/api.ts`)
* **Security**: Edge JWT signature verification (`middleware.ts`), `Content-Security-Policy` + HSTS + framing headers (`next.config.ts`), `SessionGuard`

## Local Development

```bash
cd nyuli-frontend
pnpm install
cp .env.example .env.local
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Environment Variables

* `NEXT_PUBLIC_API_URL`: FastAPI backend `/api/v1` base URL (e.g. `http://localhost:8000/api/v1`)
* `NEXT_PUBLIC_SITE_URL`: Canonical public site URL (e.g. `https://nyulifoods.com`)
* `JWT_SECRET_KEY` (**required in production**, server-only): Shared HS256 secret matching backend `SECRET_KEY` for fail-closed cryptographic JWT verification in Edge Middleware

## Verification

```bash
pnpm exec tsc --noEmit
pnpm lint
pnpm build
```
