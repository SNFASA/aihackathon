# ShopCheck Copilot — TODO

> Baseline checklist for the Next.js + Agora + ESP-Mosaico inspection assistant.

## Current baseline

- [x] Keep the Agora Next.js voice-agent starter as the web foundation.
- [x] Add local Docker Compose services for the app and PostgreSQL.
- [x] Add Prisma schema, migration, and PostgreSQL client setup.
- [x] Add local-only inspection create/list API.
- [x] Add one fixed-purpose OpenAI photo caption / visible-text endpoint.
- [x] Treat model output as a suggestion requiring officer confirmation.
- [ ] Build inspection, checklist, camera, review, and report screens.
- [ ] Build ESP-Mosaico firmware integration for Agora device audio.
- [ ] Capture photos from Mosaico and upload them to private storage.
- [ ] Link uploads to active findings using explicit evidence IDs.
- [ ] Add user authentication and per-inspection access control.

## Coding tree

~~~text
aihackathon/
├── app/
│   └── api/
│       ├── ai/
│       │   └── evidence-caption/
│       │       └── route.ts
│       └── inspections/
│           └── route.ts
├── components/                 # existing Agora voice UI
├── lib/
│   └── prisma.ts
├── prisma/
│   ├── migrations/
│   │   ├── migration_lock.toml
│   │   └── 20261128010000_init/
│   │       └── migration.sql
│   └── schema.prisma
├── compose.yaml                # local app + PostgreSQL
├── Dockerfile                  # dev and production targets
├── prisma.config.ts
├── README.md
└── TODO.md
~~~

This is the current baseline tree. Add future UI and ESP-Mosaico firmware folders when those features are implemented.

## Safeguards

- [x] OpenAI has one task: caption a photo and extract clearly visible sign text.
- [x] Pin the model in server code; ignore client prompts and model selection.
- [x] Accept JPEG, PNG, and WebP only; verify signatures and cap image size.
- [x] Limit request frequency and disable the feature in production.
- [x] Use a strict JSON schema and validate all returned fields.
- [x] Treat image text as untrusted; expose no tools, browsing, or free-form chat.
- [x] Keep the API key server-side and request non-stored responses.
- [x] Never return a compliance verdict; officer reviews every suggestion.
- [ ] Add authentication and durable rate limiting before exposing the route beyond local development.
- [ ] Confirm data retention/provider handling before using real inspection photos.

## Docker and database

- [x] Add a health-checked PostgreSQL container and named data volume.
- [x] Bind app and database ports to localhost for local development.
- [x] Apply migrations before starting the dev server.
- [x] Verify the stack with Docker Compose: app returned HTTP 200, PostgreSQL was healthy, and migrations were up to date.
- [ ] Add backup/restore guidance before using non-demo inspection records.

## Demo readiness

- [ ] Create a sample inspection through POST /api/inspections.
- [ ] Connect Mosaico microphone/speaker to Agora using Espressif's WebRTC path.
- [ ] Capture a shop photo and review the caption / visible-text suggestion.
- [ ] Show the finding, timestamp, and linked evidence in the report.
- [ ] Keep manual note/photo capture available when AI is unavailable.

