# ShopCheck Copilot

Officer-led shop inspection capture based on the Agora Next.js Conversational AI starter. English-only. Generic categories: License, Hygiene, Signboard, Other.

## Local setup

Requirements: Docker Desktop, Node.js 22+, pnpm. For a fresh clone, copy the sample environment file:

~~~powershell
Copy-Item env.local.example .env.local
~~~

Agora credentials in .env.local are needed only for /voice-demo. Keep secrets local; never commit .env.local.

Start Next.js, PostgreSQL, and MinIO:

~~~sh
docker compose up --build
~~~

Open http://localhost:3000. In a second interactive terminal, create the administrator. Password entry is hidden and requires at least 12 characters:

~~~sh
docker compose exec app pnpm auth:create-user -- admin "Pilot Admin" --admin
~~~

Create an officer account similarly:

~~~sh
docker compose exec app pnpm auth:create-user -- officer1 "Officer One"
~~~

MinIO console is at http://localhost:9001 with development-only credentials from compose.yaml. Evidence bucket is private. PostgreSQL uses port 55432. docker compose down preserves named volumes; docker compose down -v deletes database and photo data.

## Workflow
1. Sign in and create a visit.
2. Add factual notes in a category.
3. Attach the related photo before confirming.
4. Review and confirm each note.
5. Complete the visit; use Print / Save PDF on the report.

OpenAI is optional and limited to visible photo details/readable text. No compliance verdict. Agora quickstart remains at /voice-demo; transcript persistence and Mosaico integration remain TODOs.

## Agora Skills and references
- [Agora Docs](https://docs.agora.io/en/)
- [Agora Console](https://console.agora.io)
- [Agora Skills](https://docs.agora.io/en/introduction/agora-skills)
- [Agent samples](https://github.com/AgoraIO-Conversational-AI/agent-samples)
- [Recipes](https://recipes.agora.io/)
- [Mosaico](https://mosaico.ai/en)

Agora Skills are coding guidance, not runtime packages. Follow install/activation steps in the [Skills documentation](https://docs.agora.io/en/introduction/agora-skills). Exact setup depends on your editor/agent skill manager; verify the coding agent can discover the skill.

See FRD.md, TRD.md, Design.md, and TODO.md for project requirements and status.

## Pilot boundary
Compose is local development, not public deployment. It uses demo MinIO credentials and in-memory login throttling; there is no account-management UI, retention plan, or production security configuration. Do not use real inspection data until these issues are reviewed.

## Reset an account password

To reset an existing account from an interactive terminal, run this from the project folder:

~~~sh
docker compose exec app pnpm auth:reset-password -- admin
~~~

The script prompts twice without echoing the password and revokes that account's existing sessions.