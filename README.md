# ShopCheck Copilot

A voice-first inspection assistant proposal for city council officers. It captures shop findings during a visit and links each finding to its photo.

> Proposal on top of the Agora Conversational AI Next.js quickstart. This repo currently provides a browser voice-agent baseline; inspection, evidence storage, and report features are still to be built.

## Recommended idea

Officer selects License, Hygiene, Signboard, or Other; speaks an observation; takes a photo; reviews an editable assistant draft; confirms it; and sees the finding and evidence in a report. AI suggests wording but never makes the compliance decision.

We brainstormed three directions: voice-first copilot (best problem fit and demo); photo-only compliance AI (visually impressive but risky because images cannot prove every violation); remote video inspection (more complexity than the core task needs). Recommended MVP: voice + photo + structured human-confirmed finding. Add optional image captions/text suggestions later.

## Technology

- Agora Conversational AI, RTC, and RTM for voice, transcript, and status, reusing this starter.
- Next.js PWA for checklist, phone camera, review, and report.
- ESP-Mosaico as the primary physical interface: onboard microphone, speaker, touchscreen, and buttons, plus its plug-in camera module. Espressif’s esp-webrtc-solution includes an Agora path targeting ESP32-S31/Mosaico; use it for device-to-agent voice, and implement photo upload to the inspection backend separately.
- MyBot/BotStation is not required for the Mosaico + Agora path; consider it only if a specific builder/deployment feature helps.
- Optional vision model for suggestions; officer reviews them.
- Planned relational database and private object storage. Never send photo bytes over RTC/RTM.

This is not yet the completed product. Start from the existing setup instructions below. Specs: [FRD](./FRD.md), [TRD](./TRD.md), [Design](./Design.md).

Node.js 22+ and pnpm are required. [Agora Skills](https://docs.agora.io/en/introduction/agora-skills) provide development guidance; follow your coding environment's skill manager instructions. Skills are not runtime packages.

Resources: [Agora Docs](https://docs.agora.io/en/), [Console](https://console.agora.io), [Skills](https://docs.agora.io/en/introduction/agora-skills), [Agent Samples](https://github.com/AgoraIO-Conversational-AI/agent-samples), [Recipes](https://recipes.agora.io/), [MyBot](https://mybot.sg3.agoralab.co/agents/new), [BotStation Quick Start](https://mybot.sg3.agoralab.co/docs/quick-start), [Hardware](https://mybot.sg3.agoralab.co/docs/hardware-overview), [ESP-Mosaico](https://mosaico.ai/en).

Demo success: start inspection → speak finding → capture photo → confirm draft → show report with photo linked.



## Setup: cloned project (Git Bash)

Use Git Bash for the Agora CLI installer. The PowerShell command irm ... | iex is PowerShell-only and returns command-not-found in Git Bash.

1. Install Node.js 22+ and pnpm.
2. In Git Bash, install and verify the CLI:
   
   curl -fsSL https://raw.githubusercontent.com/AgoraIO/cli/main/install.sh | sh -s -- --add-to-path
   Close and reopen Git Bash, then run: agora --help
3. Log in and bind this cloned project to an Agora Console project:
   
   agora login
   agora project use <your-project>
   agora project env write .env.local
4. Install the repository dependencies and check the binding:
   
   pnpm install
   agora project doctor --deep
5. Start the app:
   
   pnpm dev
   Open http://localhost:3000

Do not run npm install agora-agents separately for this repo; it is already declared in package.json and pnpm install installs declared dependencies. Keep .env.local private and never share NEXT_AGORA_APP_CERTIFICATE.

## Install Agora Skills

From the project directory, with Node.js/npm available, install the official skill pack for compatible coding agents:

   npx skills add AgoraIO/skills

The skills activate when the assistant recognizes a relevant Agora task. For manual installation, follow the official guide and place the skills/agora directory where your coding tool reads local instructions. In Claude Code, the guide documents:

   /plugin marketplace add AgoraIO/skills
   /plugin install agora

For a team-shared Claude Code install, add --scope project to the install command. Skills guide the coding assistant; they do not install Agora SDKs or change the app runtime. Start with a prompt such as: “Use Agora Skills to choose the right approach for this project. Review the official docs, then explain the implementation plan before editing.”

Reference: [Official Agora Skills install guide](https://docs.agora.io/en/introduction/agora-skills).



## Local Docker development

This repository has a production Dockerfile plus a Compose development target. Docker Desktop (or another Docker Engine with the Compose plugin) must be running.

1. On a fresh clone only, copy env.local.example to .env.local and fill in the Agora values. Keep the file private. The local OpenAI key is already stored in this repo's ignored .env.local.
2. From the repository root, start the app and PostgreSQL:

~~~bash
docker compose up --build
~~~

Open http://localhost:3000. PostgreSQL is available to the host at localhost:55432; the app uses the Compose service name db. The database persists in the shopcheck_postgres_data volume.

Stop the services with docker compose down. To delete the local database and start fresh, run docker compose down -v; this permanently removes the named database volume.

Useful local database commands:

~~~bash
docker compose exec app pnpm db:generate
docker compose exec app pnpm db:migrate
docker compose exec app pnpm db:studio
~~~

## OpenAI task boundary

The server-side route POST /api/ai/evidence-caption accepts only imageBase64 and mimeType. It is fixed to photo captioning and visible sign-text extraction; callers cannot choose a model, prompt, URL, or other task. Inputs are limited to valid JPEG/PNG/WebP images up to 4 MB. Output is structured and must be confirmed by an officer. The endpoint is enabled only in local development and only when Compose sets OPENAI_EVIDENCE_ENABLED=true. It does not decide compliance or store image bytes in PostgreSQL.

The key is read only from server-side OPENAI_API_KEY. Do not add a NEXT_PUBLIC_ prefix or pass it to ESP-Mosaico/browser code. Image bytes are sent to the OpenAI Responses API with store=false. Add authentication and durable rate limiting before exposing this route outside local development.

The inspection API currently supports local demo create/list requests; it has no authentication and is disabled in production. Use only synthetic demo data until identity and authorization are implemented.
