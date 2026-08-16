<p align="center">
  <a href="#-quick-start">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="client/public/logo-full-dark.svg">
      <img width="760" height="200" alt="logo-full" src="https://github.com/user-attachments/assets/c0680e86-9780-44b5-b354-5878560a5063" /><svg xmlns="http://www.w3.org/2000/svg" width="760" height="200" viewBox="0 0 760 200" role="img" aria-label="Revora Health">
  <defs>
    <linearGradient id="revora-lockup-bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#1c4a7c"/>
      <stop offset=".55" stop-color="#102e52"/>
      <stop offset="1" stop-color="#0c2340"/>
    </linearGradient>
    <linearGradient id="revora-lockup-teal" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#5ac1b1"/>
      <stop offset="1" stop-color="#1b7b79"/>
    </linearGradient>
  </defs>
  <g transform="translate(30 30)">
    <rect width="140" height="140" rx="32" fill="url(#revora-lockup-bg)"/>
    <g transform="rotate(45 70 70)">
      <rect x="37.5" y="37.5" width="65" height="65" rx="16" fill="none" stroke="#ffffff" stroke-width="8.5"/>
      <rect x="57.5" y="57.5" width="25" height="25" rx="7" fill="url(#revora-lockup-teal)"/>
    </g>
  </g>
  <text x="200" y="113" font-family="ui-sans-serif, system-ui, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif" font-size="66" font-weight="700" letter-spacing="-2" fill="#10233e">Revora</text>
  <text x="200" y="152" font-family="ui-sans-serif, system-ui, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif" font-size="24" font-weight="600" letter-spacing="7" fill="#52708f">HEALTH</text>
</svg>


    </picture>
  </a>
</p>

<p align="center">
  <strong>The control tower for claim denials and prior authorizations.</strong><br>
  A single cockpit for billing and clinical review teams — cases, deadlines, documents, AI-assisted preparation, and a complete audit trail.
</p>

<p align="center">
  <img alt="Status" src="https://img.shields.io/badge/status-demo%20prototype-1b7b79">
  <img alt="AI" src="https://img.shields.io/badge/AI-locally%20mocked-102e52">
  <img alt="Submissions" src="https://img.shields.io/badge/submissions-SIMULATION-52708f">
  <img alt="Interface" src="https://img.shields.io/badge/interface-fr%20·%20en%20·%20es-5ac1b1">
  <img alt="pnpm" src="https://img.shields.io/badge/pnpm-10.34.5-17446f">
  <img alt="CI" src="https://img.shields.io/badge/CI-check%20·%20test%20·%20build-0c2340">
</p>

---

## ✨ The product

Revora Health centralizes what today gets lost between inboxes, spreadsheets, and fax machines: **claim denials** and **prior authorizations**. Every case follows a strict lifecycle, every action leaves a trace, and every deadline is visible before it is missed.

| Domain | What Revora delivers | Key safeguard |
|---|---|---|
| 🔐 **Access** | Authenticated user, organizations, memberships, and roles | The active organization is resolved **server-side** before every protected procedure |
| 📁 **Cases** | Denials, authorizations, 15 statuses, deadlines, and tasks | All transitions go through a validated **state graph** (`assertCaseTransition`) |
| 📄 **Documents** | MIME/size validation, object storage, temporary access | Org-prefixed keys, logged access, no keys stored in clear text in the database |
| 🤖 **AI** | Classification, extraction, analysis, missing evidence, drafting, rules, summaries | **Mock only** — Zod-validated outputs with mandatory `sources` and `warnings`, timestamped provenance |
| 📨 **Appeals** | Version history, approval, submission | Submission requires a stored draft with `approved` status + an idempotency key |
| 🧾 **Audit** | Access, transitions, approvals, submissions | Append-only writes to `auditLogs`, isolated per organization |
| 🌍 **Internationalization** | French, English, Spanish, localized formats, editorial overrides | IANA timezone per organization, `?lang=` parameter, admin permissions |

> ⏳ Deadline indicators (`overdue`, `urgent ≤ 24 h`, `due_soon ≤ 7 d`) and escalations are computed in the domain layer. `tasks.evaluateEscalations` **proposes** reminders — the MVP never executes automatic actions.

## ⚠️ Simulation scope

> **This project is a demonstration prototype.** No real AI provider, payer, EHR, EDI, or submission network is called. Every submission is labeled **SIMULATION** in the UI and server-side; the dashboard cases, rules, and tasks are synthetic data representing no real person, payer, or service.

## 🚀 Quick start

Prerequisites: **Node.js ≥ 20** and **pnpm** (the `packageManager` field pins version `10.34.5`).

```bash
pnpm install     # installs dependencies (wouter patch and overrides apply)
pnpm dev         # Express + Vite server, port scan from 3000
```

Then open the application at the root. In production:

```bash
pnpm build       # client bundle (Vite) + server bundle (esbuild)
pnpm start       # NODE_ENV=production node dist/index.js
```

| Command | Effect |
|---|---|
| `pnpm check` | TypeScript check (`tsc --noEmit`) |
| `pnpm test` | Vitest suite — domain, escalations, AI mock, i18n |
| `pnpm check:i18n` | `fr`/`en` catalog parity and client-side keys in use |
| `pnpm format` | Prettier across the whole repo |
| `pnpm db:push` | Generates and applies Drizzle migrations (requires `DATABASE_URL`) |

> 💡 Without `DATABASE_URL`, the app still starts: reads rely on demo data, while writes require a real MySQL instance.

## 🧱 Architecture

**One process, two applications.** Express serves the client (Vite middleware in dev, `dist/public` in prod) and mounts the tRPC API at `/api/trpc`.

```mermaid
flowchart LR
  C[Client React 19 · tRPC · Tailwind] -->|/api/trpc| R[tRPC routers<br/>system · auth · revora]
  R -->|membership + permission + Zod + audit| S[Services<br/>mock aiProvider · realtime SSE · documentAccess]
  S --> D[(MySQL · Drizzle)]
  S --> O[(Object storage<br/>presigned URLs)]
```

A few invariants that structure the code:

- **Multi-tenant everywhere** — every procedure goes through `requireOrganization(userId, orgId, permission)`; every database query filters by `organizationId`.
- **State machine** — a case's 15 statuses and their legal transitions live in `server/domain.ts`; no transition bypasses the graph.
- **Approval chain** — an appeal is only sent to (simulated) submission after a versioned draft approved via the `case:approve` permission, with a UUID idempotency key.
- **Pluggable AI** — routers call the `ai` singleton (`server/services/aiProvider.ts`), never the mock directly; a future provider would only swap one file, with outputs always Zod-validated and sourced.
- **Sealed documents** — uploads via server-side presigned URLs, reads via re-verified temporary URLs; database references are opaque tokens, never clear-text keys.

## 🔒 Security

Authentication relies on the project's OAuth foundation (signed session cookie). Hardening in place:

- **Rate limiting** per route group and **same-origin enforcement** on unsafe requests (`server/_core/index.ts`).
- **Cookies** `HttpOnly` + `SameSite=Lax` + `Secure` on encrypted requests.
- **Traceability** — sensitive mutations write to `auditLogs`, without raw clinical content.
- **pnpm supply chain** — `minimumReleaseAge: 10080` (no package younger than 7 days), `trustPolicy: no-downgrade`, `blockExoticSubdeps`, security overrides, and a `wouter@3.7.1` patch in `pnpm-workspace.yaml`.
- **Documented audit** — see `SECURITY_AUDIT_2026-08-15.md`; its invariants must be preserved on any auth / headers / storage change.

Before production use, remaining work includes: enterprise identity provider, a real invitation flow, retention policies, end-to-end encryption of sensitive data, and architecture validation by compliance and security teams.

## 🌍 Languages, formats, and shareable links

The interface is available in **French**, **English**, and **Spanish**. Language resolution: URL parameter (`?lang=fr`, `?lang=en`, `?lang=es`) → local preference → browser language. The `document.documentElement.lang` attribute is synchronized for accessibility.

Amounts, dates, and times are formatted according to the active language and the **organization's IANA timezone** (validated server-side, logged). Owners and admins have an editorial translation interface; overrides go through protected procedures, are traced in the audit log, and are pushed to connected clients via SSE. In the demo, local changes remain a preview.

## 🗺️ Roadmap

- [ ] Enterprise identity provider + real invitations
- [ ] Full persistence of cases and transitions (beyond demo data)
- [ ] Server-side connectors for AI, payers, and EDI — interfaces only, sourced Zod outputs
- [ ] Containerization (Dockerfile) and e2e tests
- [ ] Re-runnable scheduled tasks without duplicates for reminders and escalations

## 🤝 Contributing

1. `pnpm install`, then work on a branch.
2. Quality gate before any PR: `pnpm check` → `pnpm test` → `pnpm build` (reproduced by the GitHub Actions CI).
3. Every new Revora procedure follows the existing pattern: **membership gate → Zod validation → audit log**, with a dedicated permission in `server/domain.ts`.
4. User-facing strings go through `t()`; each key is added to all three catalogs.

## 👤 Author

**Mohamed El Haddioui**

[![LinkedIn](https://img.shields.io/badge/LinkedIn-profile-0A66C2?logo=linkedin&logoColor=white)](https://www.linkedin.com/in/mohamed-el-haddioui-ba8ba8170/)
[![Portfolio](https://img.shields.io/badge/Portfolio-mohamedelhaddioui.netlify.app-1b7b79?logo=netlify&logoColor=white)](https://mohamedelhaddioui.netlify.app/)
[![Email](https://img.shields.io/badge/Email-mohamedelhaddiouioffcile@gmail.com-D14836?logo=gmail&logoColor=white)](mailto:mohamedelhaddiouioffcile@gmail.com)
[![GitHub](https://img.shields.io/badge/GitHub-Revora--Health-10233e?logo=github&logoColor=white)](https://github.com/MOHAMED-EL-HADDIOUI/Revora-Health)

## 📄 License

MIT

---

<p align="center">
  <img src="client/public/logo.svg" alt="Revora Health" width="48"><br>
  <sub>Revora Health — demonstration prototype. No clinical or legal decision, and no real submission, is produced.</sub>
</p>
