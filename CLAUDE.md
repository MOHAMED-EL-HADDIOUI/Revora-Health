# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Revora Health is a SaaS prototype for managing insurance claim denials and prior authorizations (French-first UI, with `en`/`es`). It is a **simulation/demo MVP**: all AI is mocked locally, payer submissions are labeled SIMULATION, and case/rule/task data is synthetic (`shared/revora`). Do not wire in real AI providers, payers, EHRs, or EDI — any future external adapters must be server-side interfaces and must keep every output Zod-validated with `sources` + `warnings`.

## Commands

Package manager is **pnpm** (`packageManager: pnpm@10.4.1`). Dependencies are not committed — run `pnpm install` first.

```bash
pnpm dev                 # dev server (Express + Vite middleware, tsx watch, port scan from 3000)
pnpm build               # vite build (client → dist/public) + esbuild bundle (server → dist/index.js)
pnpm start               # production mode (NODE_ENV=production node dist/index.js)
pnpm check               # tsc --noEmit (the type check; there is no ESLint)
pnpm format              # prettier --write .
pnpm test                # vitest run (all tests)
pnpm test server/domain.test.ts            # single test file
pnpm test -t "escalation"                  # tests matching a name
pnpm db:push             # drizzle-kit generate && migrate (requires DATABASE_URL)
```

Notes:
- `dev`/`start` set `NODE_ENV` via `cross-env`, so they work in cmd.exe, PowerShell, and bash alike. `pnpm check:i18n` verifies fr/en catalog parity and that every `t()` key used in the client resolves (`es` spreads `en`).
- Vitest runs in a **node** environment, picking up `server/**/*.test.ts` and `client/src/**/*.test.ts`; aliases `@` → `client/src`, `@shared` → `shared` (mirrored in `tsconfig.json` and `vite.config.ts`).
- `pnpm-workspace.yaml` is load-bearing even though this is a single package: it carries security dependency overrides and a `patchedDependencies` entry for `wouter@3.7.1`. Don't remove them when updating dependencies.

## Architecture

**Single process, two apps.** `server/_core/index.ts` boots Express, which in dev mounts the Vite dev middleware (and in prod serves `dist/public`) and always mounts tRPC at `/api/trpc`. There is no separate client dev server.

`server/_core/` and `client/src/_core/` are template infrastructure (Manus webdev template — OAuth, trpc setup, storage proxy, realtime routes): touch only when necessary.

**API shape.** `server/routers.ts` composes `appRouter` from `system`, `auth` (`me`, `logout`), and `revora` routers, and exports the `AppRouter` type consumed by `createTRPCReact<AppRouter>()` in `client/src/lib/trpc.ts`. Nearly all business logic lives in `server/routers/revora.ts` (organizations, members, translations, workspace, cases, tasks, rules, documents, ai, appeals, audit).

**Multi-tenancy — the central invariant.** Every revora procedure must:
1. gate on `requireOrganization(userId, orgId, permission)` (resolves active membership via `getActiveMembership`, then `hasPermission`),
2. validate input with Zod,
3. write `createAuditLog(...)` for sensitive mutations (without raw clinical content).

Roles and the permission matrix (`case:read/write/approve/submit`, `member:manage`, `organization:manage`, `translation:manage`, `rule:read/manage`, `audit:read`) are defined in `server/domain.ts`. All DB access goes through org-scoped functions in `server/db.ts` — **any new query must filter by `organizationId`**. Client-side storage/state keys are org-prefixed (`revora-…`).

**Domain state machine.** `server/domain.ts` owns the 15 case statuses, `statusGraph`/`assertCaseTransition` (all transitions go through it), and `deadlineUrgency` levels (overdue / urgent ≤24h / due_soon ≤7d / normal). `tasks.evaluateEscalations` only *proposes* escalations — no auto-reminders or auto-actions anywhere.

**Mock AI + human approval chain.** AI endpoints go through the `ai` provider singleton (`server/services/aiProvider.ts`), currently backed by the local `mockAi` service (see Known gaps below). The submission flow is deliberately gated: `appeals.submitSimulation` requires a DB-stored draft with status `approved` (approved via `case:approve`) plus a UUID `idempotencyKey`, and always returns `mode: "simulation"` with a `SIM-…` reference. Never make submission succeed without approval, and never drop the simulation labeling.

**Lazy database.** `server/db.ts` exports `getDb()` which returns `null` when `DATABASE_URL` is unset (warns instead of throwing), so the app runs without MySQL for demo reads; writes and `drizzle-kit` need a real `DATABASE_URL`. Schema mirrors the domain model: orgs/members/invitations, cases, documents, appeal drafts (versioned, draft→approved), simulated submissions, audit logs, translation overrides — nearly all org-scoped.

**i18n.** Catalogs for `fr`/`en`/`es` live in `client/src/lib/i18n.ts`; `LanguageContext` resolves language as URL `?lang=` > localStorage `revora-language` > browser. Org-level translation overrides live in the DB (`organizationTranslationOverrides`), and changes are pushed to connected clients over SSE at `/api/events/translations` (in-process `EventEmitter` in `server/services/realtime.ts`). Each org stores an IANA timezone used for deadline formatting.

**Documents & storage.** Uploads go server-side through Forge presigned URLs to S3 (`server/storage.ts`, requires `BUILT_IN_FORGE_*` env), with org-scoped keys `revora/org-{orgId}/…`. Reads only via temporary signed URLs behind `documents.temporaryAccess`, which re-checks org membership and key prefix. Files and storage keys are never stored in the DB in clear — document references are opaque signed tokens (`server/services/documentAccess.ts`).

**Auth & hardening.** OAuth session cookie (`app_session_id`, signed with `JWT_SECRET`; see `server/_core/oauth.ts`, env contract in `server/_core/env.ts`). Rate limiters per route group and same-origin enforcement for unsafe requests live in `server/_core/index.ts`. `SECURITY_AUDIT_2026-08-15.md` documents the last audit; preserve its invariants when touching auth/headers/storage.

## Known gaps

- **AI provider seam:** `server/services/aiProvider.ts` defines the `AiProvider` interface and exports `ai` (singleton; env `AI_PROVIDER`, only `mock` implemented). Routers call `ai.*`, never `mockAi` directly — keep it that way so a future provider only swaps one file. Every output must stay Zod-validated with `sourceReferences` + `warnings`. Prompt/model versions live in `shared/aiPromptRegistry.ts`; `server/services/mockAi.eval.test.ts` enforces determinism, registry↔interface parity, and provenance stamping (`generatedByModel` + `promptVersion`) — keep both green when changing mock outputs.
- **AI provenance is partially wired:** `appeals.createMockVersion` writes `caseAnalyses` via `recordCaseAnalysis`; `appeals.submitSimulation` persists `simulatedSubmissions` with idempotency-key replay (`getSimulatedSubmissionByIdempotencyKey`, unique constraint). `extractedFacts`, `payerRules`, `patientReferences`, `notifications` still have no write path — the mock flow has no real document/case FKs to populate them.
- Demo cases/rules/timeline come from `shared/revora` and are not persisted — case transitions and task lists are in-memory/demo only. Consequently `recordCaseAnalysis` silently returns `undefined` when the case row is missing from the DB (demo mode).
- CI exists (`.github/workflows/ci.yml`: install → check → test → build); no Dockerfile, no e2e tests yet. `pnpm install` may warn about ignored build scripts (`@tailwindcss/oxide`, `esbuild`) — the build works via fallback binaries; run `pnpm approve-builds` if needed.

## Conventions

- No ESLint; formatting is Prettier (`pnpm format`), correctness is `pnpm check` + Vitest.
- New endpoints follow the existing revora pattern (membership gate → Zod → audit log) and get a matching permission in `server/domain.ts` rather than ad-hoc role checks.
- User-facing strings go through `t()` from `useLanguage()`; add keys to all three catalogs.
- `.claude/settings.json` contains a local API token — treat as sensitive, never commit secrets.
