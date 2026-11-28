# ShopCheck: shop inspection capture for ESP-Mosaico

ShopCheck turns the ESP-Mosaico into a pocket inspection device for city council officers.
During a shop visit the officer taps what they found (the inspection **area** and how serious it is),
records it on the spot, and sees an immediate confirmation. Critical findings turn the whole screen red
and are marked **Flagged for supervisor**, so nothing serious is left for the report written hours later.

Built at the Agora × Espressif Physical AI Hackathon Malaysia 2026 (Best Human-AI Experience track).

![Capture screen](images/1-capture.png)

## The problem

Officers check shop licences, hygiene and signboards, then write their reports hours later from memory
and phone photos. Details get lost, and findings are hard to match to the evidence that supports them.

## How it works

1. **Pick the area:** Licence, Hygiene or Signboard.
2. **Pick the severity:** Low, Medium, High or Critical. The officer decides the rating; the device never judges compliance.
3. **Tap Record finding.** A confirmation shows the finding number, severity and area.
4. **Critical findings** fill the screen red with *Flagged for supervisor*.
5. The screen returns to capture after 3 seconds (or tap **Next finding**). The header keeps a running count
   of findings and critical findings, and the hint line shows the last finding.

| Recorded | Critical | Running count |
| --- | --- | --- |
| ![Recorded](images/2-recorded.png) | ![Critical](images/3-critical.png) | ![Counters](images/4-counters.png) |

If the officer taps Record before choosing both an area and a severity, ShopCheck asks them to pick both first.

## Part of a bigger system

ShopCheck is the on-device piece of our hackathon project. The companion web app (Python + Agora Conversational AI)
lets the officer dictate findings by voice, links every finding to its photo, raises live alerts for critical
findings on a supervisor dashboard, and generates the inspection report automatically.
Source: https://github.com/SNFASA/aihackathon/tree/Rahman

## Current version (v1)

- Runs fully offline on the device; findings are counted on screen for this session.
- Not yet included: sending findings to the web app over Wi-Fi, taking photos with the camera module,
  and vibration on critical findings. These are planned next.

## Build from source

Created with the official [esp-mosaico-vibe](https://github.com/esp-mosaico/esp-mosaico-vibe) workspace
(ESP-IDF pinned for esp32s31, GSP UI).
To build, place this folder at `esp-mosaico-vibe/projects/shopcheck` (its paths are relative to that workspace).

```sh
python mosaico.py project sim --project projects/shopcheck --interactive
python mosaico.py iris system-update --project projects/shopcheck
```

UI scene: `components/app_hello/ui/main.json`. Controller: `components/app_hello/app_hello.c`.
