# Physical AI Hackathon toolkit (personal)

Agora × Espressif Physical AI Hackathon Malaysia: Python voice-agent backend, Claude Code config, hardware workspace and cheat sheets.

## Quickstart (fresh machine)
```powershell
git clone --recurse-submodules <this-repo-url>
cd ClaudeCodePrompt
uv venv --python 3.12 .venv
uv pip install -r requirements.txt
copy .env.example .env   # then fill AGORA_APP_ID / AGORA_APP_CERTIFICATE
.venv\Scripts\python -m uvicorn backend.app:app --reload --port 8000
```
Open http://localhost:8000, press **Start talking**, and speak to the agent with your laptop mic.

Other tools:
- Agora CLI: `irm https://dl.agora.io/cli/install.ps1 | iex` (PowerShell 7) then `agora login`
- Claude Code: on first open, accept the `agora-skills` marketplace/plugin prompt (gives Agora Skills + Agora MCP)

## What's here
| Path | Purpose |
|---|---|
| `CLAUDE.md` | Rules + context Claude Code reads every session |
| `backend/` | FastAPI + `agora-agents` SDK: start/stop/say/history for voice agents, browser test client |
| `prompts/agent.md` | Default agent system prompt (edit first for the chosen problem) |
| `hardware/esp-mosaico-vibe/` | Official ESP-Mosaico vibe-coding workspace (submodule) |
| `docs/agora-cheatsheet.md` | Links, SDK snippets, architecture |
| `docs/demo-checklist.md` | Timeline, video script, README/submission checklist |
| `.mcp.json` / `.claude/settings.json` | Espressif MCP servers, Agora plugin |

---

## My Claude Code working notes

1) before asking claude code to code make sure it brainstorm first and then consult/ask permission.
2) Explore > plan > confirm > code > commit (basically iteration 2-3 times)
3) Teach Claude to use your tools
4) Tailor the workflow to the task
5) give more context to claude. CLAUDE.MD and put it in project-root/
6) configure CLAUDE.md, MCP servers, permissions, and slash commands for your team, and check them into git

Interlude Keybindings

1. Shift+tab to auto-accept edits
2. '#' to create a memory
3. ! to enter bash mode
4. @ to add a file/folder to context
5. Esc to cancel
6. Double-esc to jump back in history, --resume to resume
7. ctrl+r for verbose output
8. /vibe
