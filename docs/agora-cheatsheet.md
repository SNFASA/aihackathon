# Agora + ESP-Mosaico cheat sheet

## Before the event (every team member)
- [ ] Register on Luma (the QR code is your attendance)
- [ ] Join Agora Discord: https://discord.gg/Y8uamt6KNc
- [ ] Create an Agora account: https://console.agora.io, create a project, copy **App ID + App Certificate** into `.env`

## Architecture in one picture
```
ESP-Mosaico (mic/speaker/camera/touch)
      │  RTC audio (WHIP)  ← MyBot firmware already does this
      ▼
Agora channel  ◄──────── Agora Conversational AI agent (ASR → LLM → TTS, Agora-managed models)
      ▲                         ▲
browser test client       our Python backend (backend/app.py) starts/stops agents,
(backend/static)          sets the prompt, makes it say things, reads history
```

## Key links (from the participant handbook)
| What | Link |
|---|---|
| Agora docs | https://docs.agora.io/en/ |
| Console | https://console.agora.io |
| Python server SDK | https://github.com/AgoraIO/agora-agents-python (`pip install agora-agents`) |
| Node/TS server SDK | https://github.com/AgoraIO/agora-agents-ts |
| Voice agent samples | https://github.com/AgoraIO-Conversational-AI/agent-samples |
| Agora Skills (Claude plugin) | https://docs.agora.io/en/introduction/agora-skills |
| Agora MCP | https://mcp.agora.io |
| Recipes (131 working examples) | https://recipes.agora.io/ |
| ESP-Mosaico | https://mosaico.ai/en · guide https://mosaico.ai/en/guide |
| Mosaico vibe workspace | https://github.com/esp-mosaico/esp-mosaico-vibe |
| Mosaico MyBot demo (device ↔ Agora) | https://github.com/qiuyanli1990/mosaico-BotStation · https://mybot.sg3.agoralab.co/ |
| Submission | https://hackathon.convoai.club/sign-in |

## Python SDK essentials
```python
from agora_agent import Agent, Agora, Area, DeepgramSTT, OpenAI, MiniMaxTTS
client = Agora(area=Area.AP, app_id=..., app_certificate=...)
agent = (Agent(client=client, turn_detection={"language": "en-US"})
         .with_stt(DeepgramSTT(model="nova-3", language="en"))
         .with_llm(OpenAI(model="gpt-4o-mini", system_messages=[...], greeting_message="Hi"))
         .with_tts(MiniMaxTTS(model="speech_2_6_turbo", voice_id="English_captivating_female1")))
session = agent.create_session(channel="c1", agent_uid="1001", remote_uids=["*"])
agent_id = session.start()
session.say("text") · session.get_history() · session.update(props) · session.stop()
```
- No vendor keys means Agora-managed models. Add `api_key=` for BYOK.
- Also available: `Anthropic`, `Gemini` LLMs, `ElevenLabsTTS`, `CartesiaTTS`, `with_mllm()` for realtime multimodal.
- `pipeline_id=` reuses a pipeline built in Agora AI Studio.

## Mosaico firmware (only if needed)
- ESP-IDF pinned to master `7b9cc1ac…` for `esp32s31`; it's several GB. Mac/Linux is the documented host.
- The workspace has a **PC simulator**: `python mosaico.py project sim --project projects/<app> --interactive`.
- Device modes: hold Power while off = **Vibe Mode** (install/maintain over USB).
