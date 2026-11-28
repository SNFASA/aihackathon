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

## A-to-Z demo walkthrough

The development-only demo seeder adds two synthetic visits to the account you name. It does not delete or overwrite existing records. Each sample photo is a watermarked illustration, not real evidence.

~~~sh
docker compose exec app pnpm demo:seed -- officer1
~~~

Use the exact username of an existing account, such as `admin` or `officer1`, then refresh the dashboard.

1. Open **Harbor Lane Grocer (DEMO)**, marked **In progress**. It has one draft finding and three officer-confirmed sample findings, all linked to synthetic illustrations.
2. Review and edit the draft Hygiene note. Confirm it only after reading it; the sample data remains clearly labelled as synthetic.
3. To demonstrate actual capture, use **Add photo** on a draft finding and select a non-sensitive sample image. The uploaded photo is private and linked to that finding.
4. Confirm the remaining draft notes. The app enables **Complete inspection** only after all findings are confirmed.
5. Complete the visit, open **View report / Save PDF**, and use **Print / Save PDF**.
6. Return to the dashboard and open **Maple Corner Café (DEMO)**, already completed, to show a finished report with all four categories and linked demo illustrations.

Rerun the seed command to reuse the same sample record IDs. It does not reset officer edits or remove records. Delete demo records manually only if you intentionally want to remove them. Demo notes, photos, and audit events are synthetic and must never be presented as a real council inspection.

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

The script prompts twice without echoing the password and revokes that account’s existing sessions.
