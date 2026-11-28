# ShopCheck architecture

![ShopCheck architecture](architecture.png)

```mermaid
flowchart LR
    officer([Officer]) -->|speaks, taps, snaps| device

    subgraph shop[In the shop]
        device[ESP-Mosaico<br/>ShopCheck IDEA<br/>mic and speaker, camera,<br/>touchscreen, vibration]
    end

    subgraph agora[Agora cloud]
        rtc[RTC channel<br/>live audio, both ways]
        agent[Conversational AI agent<br/>speech to text, LLM, text to speech]
        rtc <--> agent
    end

    subgraph backend[ShopCheck backend: Python + FastAPI]
        api[Starts and configures the agent<br/>Turns spoken drafts into findings<br/>Links each finding to its photo<br/>Flags critical findings<br/>Builds the report]
    end

    device <-->|live voice| rtc
    agent -->|transcript| api
    api -->|starts agent, sets prompt| agent
    device -->|photo + finding over Wi-Fi| api

    api --> dash[Supervisor dashboard<br/>trends, repeat issues]
    api --> alert[Critical alert<br/>sent on confirmation]
    api --> report[Inspection report<br/>every finding with its photo]
```

Every finding stays a draft until the officer confirms it. The AI never decides compliance.

To redraw the PNG: `python docs/make_architecture.py` (needs Pillow).
