# CLAUDE.md: Physical AI Hackathon toolkit

## Context
- Event: Agora × Espressif Physical AI Hackathon Malaysia. **Build window is about 3.5h** (11:00–15:30, lunch 12–1).
- Judging: Round 1 = 2-min demo video + README + architecture overview + Agora explanation. **Code is not run.**
  Weights: Physical AI & technical 25%, Agora integration 15%, functionality 15%, innovation 15%, impact 15%, demo 15%.
- **Track (locked): Best Human-AI Experience.** Problem: help city council officers capture evidence and record
  findings while inspecting a shop (licences, hygiene, signboards). Each finding must be linked to its photo.
  Today they write reports hours later from memory and phone photos.
- Hardware: ESP-Mosaico (ESP32-S31, 480×480 round touchscreen, mic/speaker (ES8311), IMU, vibration motor,
  camera module, interaction module: LEDs, touch pads, PIR, IR, light sensor). Kits exist **only at the event**.

## Working rules
1. Brainstorm first, then ask before coding. Flow: explore → plan → confirm → code → commit. Iterate 2–3 times.
2. Bias to the smallest thing that demos end to end. A working ugly demo beats a polished half-demo.
3. Never commit secrets (`.env`, `sdkconfig.local`, firmware images with credentials).
4. For any Agora API question, use the **Agora MCP** (`agora-docs-mcp`, from the `agora` plugin) or Agora Skills before writing code.
   Docs fallback: https://docs.agora.io/llms.txt and append `.md` to any docs URL.
5. For ESP-IDF / Mosaico questions, use the `esp-pilot` and `esp-component-registry` MCP servers, and follow
   `hardware/esp-mosaico-vibe/AGENTS.md` when working inside that folder.

## Layout
- `backend/app.py`: FastAPI + `agora-agents` Python SDK. Starts/stops voice agents, issues client tokens.
- `backend/static/index.html`: browser test client (talk to the agent via laptop mic).
- `prompts/agent.md`: the agent's default system prompt. Edit this first when adapting to a problem.
- `hardware/esp-mosaico-vibe/`: official Mosaico vibe-coding workspace (git submodule). Firmware is C / ESP-IDF.
- `docs/`: cheat sheets (Agora, hardware, demo checklist).

## Commands (Windows)
- Setup: `uv venv --python 3.12 .venv` then `uv pip install -r requirements.txt`
- Run backend: `.venv\Scripts\python -m uvicorn backend.app:app --reload --port 8000`
- Agora CLI: `agora login`, `agora init <name> --template nextjs`, `agora project env write server/.env.local`
