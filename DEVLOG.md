# CVMatch — Developer Log

A record of how this project was built: decisions made, problems hit, and how each was resolved.

---

## Project Overview

**CVMatch** is a web app that lets job seekers paste a job description and upload their CV as a PDF. An AI model analyses the two documents and returns a structured JSON response containing:

- An overall match score (0–100)
- A one-sentence verdict
- Per-category scores: technical skills, experience, education, project relevance
- A list of strengths and gaps
- Side-by-side CV rewrite suggestions
- Quick-win action tips

The motivation was simple: job seekers often apply without knowing how well their CV actually matches a role. This tool makes that gap visible and actionable in under 15 seconds.

---

## Tech Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 16 (App Router) | Latest stable, file-based routing, server components, API routes — everything in one repo |
| Styling | TailwindCSS v4 + shadcn/ui | Utility-first with a component library for consistent UI without bespoke CSS |
| Auth | Clerk v7 | Drop-in auth with pre-built sign-in/sign-up UI, works out of the box with Next.js App Router |
| Database | Supabase (Postgres) | Managed Postgres with a JS client; free tier is sufficient for MVP |
| AI | Google Gemini 2.5 Flash (`@google/genai`) | Originally planned with Anthropic Claude, switched to Gemini due to no active API credits. Gemini's `responseMimeType: 'application/json'` config makes structured output reliable |
| PDF parsing | pdf2json | See bug log below — two other libraries were tried first |
| Deployment | Vercel (planned) | Zero-config Next.js deployments |
| Language | TypeScript (strict) | Enforced throughout; no plain JS files |

---

## Setup Steps (in order)

### 1. Node version

Node 20 is required. The `shadcn` CLI dependency `tinyexec` will not run on Node 18.

```bash
nvm use 20
node -v  # v20.x.x
```

### 2. Claude Code

Installed and used as the primary coding assistant throughout the build session.

```bash
npm install -g @anthropic-ai/claude-code
```

### 3. Project scaffolding

```bash
npx create-next-app@latest cv-scorer \
  --typescript \
  --tailwind \
  --eslint \
  --app \
  --src-dir \
  --import-alias "@/*"
cd cv-scorer
```

### 4. Dependencies

```bash
# Auth
npm install @clerk/nextjs

# Database
npm install @supabase/supabase-js

# AI
npm install @google/genai

# PDF parsing
npm install pdf2json
npm install --save-dev @types/pdf2json

# UI primitives
npm install lucide-react clsx tailwind-merge class-variance-authority @radix-ui/react-label
```

> **Note:** `@anthropic-ai/sdk` and `pdf-parse` are still present in `package.json` as artefacts of earlier attempts. Neither is actively used. `pdf2json` is the PDF parser in production use.

### 5. shadcn/ui components

The shadcn CLI was not fully functional in this environment (Node 20 required, but some CLI prompts timed out). Components were written manually to the shadcn spec:

- `src/components/ui/button.tsx`
- `src/components/ui/card.tsx`
- `src/components/ui/textarea.tsx`
- `src/components/ui/label.tsx`

### 6. Environment variables

Create `.env.local` in the project root (never committed — excluded by `.gitignore` via `.env*`):

```env
# Clerk
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=sb_publishable_...

# Google Gemini
GOOGLE_GENERATIVE_AI_API_KEY=AIza...
```

> **Supabase key naming:** Supabase's dashboard now labels the anon/public key as `PUBLISHABLE_DEFAULT_KEY`, not `ANON_KEY`. The env var name in `src/lib/supabase.ts` must match this exactly.

### 7. Supabase schema

Run in the Supabase SQL editor:

```sql
create table analyses (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  job_description text not null,
  cv_text text not null,
  overall_score integer,
  result_json jsonb,
  created_at timestamp default now()
);
```

---

## What Was Built

### Folder structure

```
src/
├── proxy.ts                          ← Clerk middleware (see bug #3)
├── app/
│   ├── layout.tsx                    ← ClerkProvider wraps entire app
│   ├── page.tsx                      ← Landing page + input form
│   ├── globals.css
│   ├── (auth)/
│   │   ├── sign-in/page.tsx
│   │   └── sign-up/page.tsx
│   ├── (dashboard)/
│   │   ├── dashboard/page.tsx        ← Past analyses list
│   │   └── results/[id]/page.tsx     ← Individual result view
│   └── api/
│       └── analyse/route.ts          ← Core API route
├── components/
│   ├── ScoreCard.tsx                 ← Overall score + category bars
│   ├── GapList.tsx                   ← Strengths, gaps, quick wins
│   ├── RewriteSuggestion.tsx         ← Before/after CV rewrites
│   └── ui/
│       ├── button.tsx
│       ├── card.tsx
│       ├── label.tsx
│       └── textarea.tsx
└── lib/
    ├── claude.ts                     ← Gemini API call + prompt
    ├── pdf-parser.ts                 ← pdf2json wrapper
    └── supabase.ts                   ← Supabase client
```

### Landing page (`src/app/page.tsx`)

Client component. Handles:
- Job description textarea
- PDF drag-and-drop / click-to-upload
- Converts PDF to base64 and sends JSON to `/api/analyse` (not `FormData` — see bug #4)
- Content-type guard on the response to catch Clerk auth redirects before calling `res.json()`
- Redirects to `/results/[id]` on success

### API route (`src/app/api/analyse/route.ts`)

Full pipeline in a single `POST` handler:

```
1. auth()                → Clerk userId, 401 if missing
2. req.json()            → extract jobDescription (string) + cvBase64 (string)
3. Validate inputs       → 400 if missing or wrong type
4. Size check            → 400 if decoded bytes > 5 MB
5. Buffer.from(base64)   → extractTextFromPDF(buffer) via pdf2json
6. analyseCV()           → Gemini API call, returns parsed JSON
7. supabase.insert()     → save to analyses table
8. return { id }         → client redirects to /results/[id]
```

### AI wrapper (`src/lib/claude.ts`)

Uses `@google/genai`. The `responseMimeType: 'application/json'` config key constrains Gemini to return valid JSON without markdown fences, making `JSON.parse(response.text)` reliable.

### PDF parser (`src/lib/pdf-parser.ts`)

Thin wrapper around `pdf2json`. Uses the event-based API (`pdfParser_dataReady` / `pdfParser_dataError`) to resolve a Promise from a Buffer.

### Results page (`src/app/(dashboard)/results/[id]/page.tsx`)

Server component. Fetches the row from Supabase by UUID, verifies `user_id` matches the Clerk session, then renders `ScoreCard`, `GapList`, and `RewriteSuggestion`.

### Dashboard (`src/app/(dashboard)/dashboard/page.tsx`)

Server component. Fetches all analyses for the current user ordered by `created_at DESC`, renders a card list with score and date. Empty state includes a CTA to run a first analysis.

---

## Bugs Encountered and Fixed

### Bug 1: shadcn CLI fails on Node 18

**Symptom:** `npx shadcn@latest init` threw a runtime error during install.
**Cause:** The CLI's `tinyexec` dependency requires Node ≥ 20.
**Fix:** Switched to Node 20 via `nvm`. For the components already needed (`Button`, `Card`, `Textarea`, `Label`), wrote them manually to the shadcn component spec rather than re-running the CLI.

---

### Bug 2: `pdf-parse` crash — multiple iterations

This bug went through four distinct phases:

**Phase 1 — Wrong API assumption**
`pdf-parse` v1 was a function: `pdfParse(buffer)`. v2 changed to a class: `new PDFParse()`. The code was updated to use the class API.

**Phase 2 — Worker not configured**
The class API required a worker script path that wasn't set up. Attempting to configure it led to further issues.

**Phase 3 — `DOMMatrix not defined`**
`pdf-parse` v2 depends on `pdfjs-dist` v5, which requires browser APIs (`DOMMatrix`, `canvas`) not available in the Node.js server runtime.

**Fix:** Replaced `pdf-parse` entirely with `pdf2json`, which has no browser API dependencies and works cleanly in a Node server environment via its event-based Buffer API.

---

### Bug 3: Clerk middleware not found / 404 on all routes

**Symptom:** Every route returned 404. Server logs showed `proxy.ts` appearing in every request line.
**Cause:** Next.js 16 changed the middleware filename constant from `middleware` to `proxy` (`PROXY_FILENAME = 'proxy'`). The Clerk middleware had been placed in `src/middleware.ts`, which Next.js 16 no longer recognises.
**Fix:** Renamed `src/middleware.ts` → `src/proxy.ts`. All routes resolved immediately.

> The tell was in the dev server logs: every line included `(proxy.ts: 24ms)` — Next.js was loading `proxy.ts` as the middleware layer, not `middleware.ts`.

---

### Bug 4: `500 — Failed to find Server Action` on form submit

**Symptom:** The form submission returned a 500 with "Failed to find Server Action" in the body.
**Cause:** The form was submitting as `multipart/form-data`. Next.js 16 routes all `multipart/form-data` POST requests through its Server Action handler, which looks for an `$ACTION_ID` field. A plain `fetch()` POST with `FormData` doesn't include this, so the handler rejects it.
**Fix:** Changed the submission to encode the PDF as base64, serialise everything as JSON, and POST with `Content-Type: application/json`. The API route reads `req.json()` instead of `req.formData()`.

---

### Bug 5: `"Failed to fetch"` CORS error

**Symptom:** The browser console showed a CORS error on the `/api/analyse` fetch.
**Cause:** The user wasn't signed in. Clerk's middleware was redirecting the request to its hosted sign-in page (`clerk.accounts.dev`), a cross-origin URL. The browser blocked this as a CORS violation.
**Fix (two parts):**
1. Added `NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in` to `.env.local` so Clerk redirects to a local route, not its hosted domain.
2. Implemented `src/app/(auth)/sign-in/page.tsx` and `sign-up/page.tsx` with Clerk's `<SignIn />` and `<SignUp />` components, giving those local routes a real page to render.

---

### Bug 6: `"Unexpected token '<'"` JSON parse error

**Symptom:** The client-side `res.json()` call threw a JSON parse error. The response was HTML.
**Cause:** The user was signed in but Clerk was still redirecting `/api/analyse` responses to the sign-in page in some cases. `fetch()` follows redirects silently, `res.ok` was `true`, but the body was an HTML page, not JSON.
**Fix:** Added a content-type check before calling `res.json()`:
```ts
const contentType = res.headers.get('content-type') ?? ''
if (!contentType.includes('application/json')) {
  router.push('/sign-in')
  return
}
```

---

### Bug 7: `502 — Analysis failed` — Anthropic API no credits

**Symptom:** The API route returned 502 with the Anthropic error: "You have no active API credits."
**Cause:** The Anthropic account had no free tier credits remaining.
**Fix:** Replaced `@anthropic-ai/sdk` with `@google/genai` (Google Gemini). The prompt structure and JSON output contract remained identical.

---

### Bug 8: `429` — Gemini model quota exhausted

**Symptom:** Gemini returned 429 with `limit: 0` on multiple model versions.
**Attempted models in order:**
- `gemini-2.0-flash-lite` → 429, `limit: 0`
- `gemini-2.0-flash` → 429, `limit: 0`
- `gemini-1.5-flash` → 404 (not available on this project/API key)

**Fix:** Switched to `gemini-2.5-flash`, which was confirmed present via the Gemini models list API and has a functional free-tier quota on this key.

---

### Bug 9: `ClerkProvider` missing

**Symptom:** Auth redirects silently failed; `useAuth()` returned `isSignedIn: undefined` on the client.
**Cause:** `ClerkProvider` had not been added to `src/app/layout.tsx`.
**Fix:** Wrapped the root layout's `<html>` tree in `<ClerkProvider>`.

---

## Current Status

The full MVP pipeline is working end-to-end:

- [x] Landing page with job description input and PDF upload
- [x] `POST /api/analyse` — auth, parse, extract, AI score, save
- [x] Results page with score, category breakdown, strengths/gaps, rewrite suggestions
- [x] Dashboard with past analyses history
- [x] Clerk auth (sign in / sign up / protected routes)
- [x] Supabase persistence
- [x] Git repo + pushed to GitHub at `github.com/eghosa40/cvmatch`

---

## What's Next

- [ ] **Deploy to Vercel** — connect the GitHub repo, add all env vars in the Vercel dashboard
- [ ] **Supabase RLS** — add Row Level Security policies so users can only query their own rows (currently enforced in app code only)
- [ ] **Rate limiting** — the `/api/analyse` route has no rate limiter; add one (e.g. Upstash Redis + `@upstash/ratelimit`) before making the app public
- [ ] **Loading skeleton** — the results page fetches server-side; add a Suspense boundary with a skeleton for perceived performance
- [ ] **Share link** — make result pages publicly accessible by UUID (remove the `user_id` ownership check, or add a `public` flag to the row)
- [ ] **Error telemetry** — integrate Sentry or similar to catch Gemini / Supabase failures in production
