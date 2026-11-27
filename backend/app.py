"""Minimal Agora Conversational AI backend.

Run:   .venv\\Scripts\\python -m uvicorn backend.app:app --reload --port 8000
Open:  http://localhost:8000  (browser test client: talk to the agent with your mic)

Endpoints
  GET  /health                     -> config check (never returns secrets)
  POST /agent/start                -> start a voice agent in a channel, returns a client token
  POST /agent/{agent_id}/say       -> make the agent speak a given text
  GET  /agent/{agent_id}/history   -> conversation history
  POST /agent/{agent_id}/stop      -> stop the agent
"""

from __future__ import annotations

import os
import random
import time
import warnings
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel

warnings.filterwarnings("ignore", category=UserWarning, module="pydantic")

from agora_agent import (  # noqa: E402
    Agent,
    Agora,
    Area,
    DeepgramSTT,
    MiniMaxTTS,
    OpenAI,
    expires_in_hours,
    generate_client_token,
)

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")

APP_ID = os.getenv("AGORA_APP_ID", "")
APP_CERT = os.getenv("AGORA_APP_CERTIFICATE", "")
AREA = getattr(Area, os.getenv("AGORA_AREA", "AP").upper(), Area.AP)
PROMPT_FILE = ROOT / "prompts" / "agent.md"
AGENT_UID = "1001"

app = FastAPI(title="Hackathon Agora backend")
_sessions: dict[str, object] = {}  # agent_id -> AgentSession (in-memory; fine for a demo)


def _require_creds() -> None:
    if not APP_ID or not APP_CERT:
        raise HTTPException(500, "AGORA_APP_ID / AGORA_APP_CERTIFICATE missing. Copy .env.example to .env and fill them in.")


def _default_prompt() -> str:
    return PROMPT_FILE.read_text(encoding="utf-8") if PROMPT_FILE.exists() else "You are a helpful, concise voice assistant."


class StartRequest(BaseModel):
    channel: str | None = None
    user_uid: int | None = None
    prompt: str | None = None
    greeting: str = "Hi! I'm listening. How can I help?"
    language: str = "en-US"


class SayRequest(BaseModel):
    text: str


@app.get("/health")
def health() -> dict:
    return {"ok": True, "app_id_set": bool(APP_ID), "app_certificate_set": bool(APP_CERT), "area": AREA.name}


@app.post("/agent/start")
def start_agent(req: StartRequest) -> dict:
    _require_creds()
    channel = req.channel or f"hack-{int(time.time())}"
    user_uid = req.user_uid or random.randint(10_000, 99_999)

    client = Agora(area=AREA, app_id=APP_ID, app_certificate=APP_CERT)
    # No vendor API keys -> Agora-managed models. Swap providers/models here (see docs/agora-cheatsheet.md).
    agent = (
        Agent(client=client, turn_detection={"language": req.language})
        .with_stt(DeepgramSTT(model="nova-3", language="en"))
        .with_llm(
            OpenAI(
                model="gpt-4o-mini",
                system_messages=[{"role": "system", "content": req.prompt or _default_prompt()}],
                greeting_message=req.greeting,
                failure_message="Sorry, give me a moment.",
                max_history=30,
                params={"max_tokens": 512, "temperature": 0.6},
            )
        )
        .with_tts(MiniMaxTTS(model="speech_2_6_turbo", voice_id="English_captivating_female1"))
    )
    session = agent.create_session(
        channel=channel,
        agent_uid=AGENT_UID,
        remote_uids=["*"],
        name=f"agent-{channel}",
        idle_timeout=60,
        expires_in=expires_in_hours(2),
    )
    try:
        agent_id = session.start()
    except Exception as e:  # surface Agora's error message instead of a bare 500
        raise HTTPException(502, f"Agora start failed: {e}") from e
    _sessions[agent_id] = session

    return {
        "agent_id": agent_id,
        "app_id": APP_ID,  # App ID is public; the certificate never leaves the server
        "channel": channel,
        "user_uid": user_uid,
        "user_token": generate_client_token(APP_ID, APP_CERT, channel, user_uid),
    }


def _get(agent_id: str):
    s = _sessions.get(agent_id)
    if s is None:
        raise HTTPException(404, "Unknown agent_id (server restarted?)")
    return s


@app.post("/agent/{agent_id}/say")
def say(agent_id: str, req: SayRequest) -> dict:
    _get(agent_id).say(req.text)
    return {"ok": True}


@app.get("/agent/{agent_id}/history")
def history(agent_id: str):
    return _get(agent_id).get_history()


@app.post("/agent/{agent_id}/stop")
def stop(agent_id: str) -> dict:
    _get(agent_id).stop()
    _sessions.pop(agent_id, None)
    return {"ok": True}


@app.get("/")
def index() -> FileResponse:
    return FileResponse(ROOT / "backend" / "static" / "index.html")
