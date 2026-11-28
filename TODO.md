# ShopCheck Copilot — TODO

Generic working categories: License, Hygiene, Signboard, Other.

## Implemented
- [x] Agora Next.js / TypeScript starter retained; voice demo at /voice-demo.
- [x] Authenticated officer home and individual username/password sessions.
- [x] PostgreSQL + Prisma records for accounts, visits, findings, evidence metadata, audit.
- [x] Admin/officer roles and per-inspection ownership.
- [x] Draft factual notes, edit, officer confirmation, completion.
- [x] Private MinIO photo storage; explicit finding links.
- [x] Authenticated report with linked photos and browser Print / Save PDF.
- [x] Fixed-purpose AI caption / visible-text API; no verdict.
- [x] CLI account creation with hidden password prompt.
- [x] Local-only, idempotent synthetic demo seeder for active and completed visit flows.

## Remaining
- [ ] Agora transcript to editable finding draft.
- [ ] ESP-Mosaico voice/camera bridge and reliability verification.
- [ ] Add photos to confirmed findings before visit completion.
- [ ] Account management, recovery, durable limits, retention, deletion, backup.
- [ ] Official council checklist before replacing generic categories.
- [ ] Production security review.

## Coding tree

~~~text
aihackathon/
├── app/
│   ├── api/
│   │   ├── ai/
│   │   │   └── evidence-caption/route.ts
│   │   ├── auth/
│   │   │   ├── login/route.ts
│   │   │   ├── logout/route.ts
│   │   │   └── session/route.ts
│   │   ├── evidence/[id]/route.ts
│   │   ├── findings/[id]/
│   │   │   ├── route.ts
│   │   │   └── confirm/route.ts
│   │   └── inspections/
│   │       ├── route.ts
│   │       └── [id]/
│   │           ├── route.ts
│   │           ├── findings/route.ts
│   │           ├── evidence/route.ts
│   │           └── finalize/route.ts
│   ├── inspections/[id]/
│   │   ├── page.tsx
│   │   └── report/page.tsx
│   ├── login/page.tsx
│   ├── voice-demo/page.tsx
│   └── page.tsx
├── components/shopcheck/
│   ├── InspectionDashboard.tsx
│   ├── InspectionWorkspace.tsx
│   └── PrintReport.tsx
├── public/demo-evidence/
│   ├── cleaning-log.svg
│   ├── hygiene.svg
│   ├── license.svg
│   └── signboard.svg
├── scripts/
│   ├── create-user.ts
│   └── seed-demo.ts
├── prisma/
│   ├── migrations/
│   └── schema.prisma
├── compose.yaml
├── Dockerfile
├── FRD.md
├── TRD.md
├── Design.md
└── TODO.md
~~~
## Checks
- [x] Prisma generate and schema validation.
- [x] TypeScript check and ESLint.
- [x] Docker Compose configuration validation.
- [ ] Manual Docker/browser walkthrough.
- [ ] Automated tests (not run).

## Safeguards
AI only describes visible photo content and readable text; no compliance verdict or auto-confirmation. Private MinIO photos are served through authenticated routes and never sent through Agora RTC/RTM. Compose credentials are demo-only. Never commit .env.local. Do not expose this local pilot publicly before production security review.
