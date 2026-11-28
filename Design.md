# ShopCheck Copilot — Design

**Status:** Officer dashboard, inspection workspace, and print-ready report implemented as a local pilot UI. English-only; generic categories are License, Hygiene, Signboard, and Other.

## Goal

Help officers capture observations and evidence quickly and know what was saved. Make the experience field-ready, high contrast, readable outdoors, explicit about status, evidence-linked, human-confirmed, and usable without voice.

## Information architecture

1. Sign in and create a visit with shop and location.
2. Inspection: generic category, factual note, photo, recent findings.
3. Finding review: draft text, category, photo, edit and confirm.
4. Summary: findings, evidence, timestamps, unresolved drafts.
5. Report: final review and browser print-to-PDF.

## Mobile screen sketch

    ┌─────────────────────────────────┐
    │ Shop 042 • Inspection in progress│
    │ Voice ready                      │
    ├─────────────────────────────────┤
    │ License 2/3   Hygiene 1/4        │
    │ Signboard 0/2                    │
    │ Current category: Hygiene        │
    │          [ Hold to speak ]        │
    │ [ Take photo ]   [ Type note ]    │
    ├─────────────────────────────────┤
    │ Hand-washing sign not visible    │
    │ [Photo] Draft • 10:42            │
    │ [Review and confirm]             │
    └─────────────────────────────────┘

Desktop can show live inspection and findings side by side.

## Interactions and states

Select category; speak and see transcript; take photo and see preview/upload progress; attach only after explicit capture; agent summarizes and asks one short clarification if useful; review offers Edit, Confirm, Discard.

Show editable text, category, capture time, photo, and save state. AI suggestions are labeled and uncertain output can be ignored. Confirmation is deliberate, never inferred. Summary groups by category and flags unresolved drafts.

| State | UI copy/behavior |
| --- | --- |
| Ready | “Ready to capture” |
| Listening | Mic indicator, “Listening,” visible stop |
| Processing | “Preparing a draft…”; manual controls remain available |
| Review | “Review this draft before adding it to the report” |
| Uploading | Progress; not yet called saved |
| Saved | “Finding saved” and timestamp |
| Voice disconnected | “Voice unavailable. You can type a note and take a photo.” |
| Save failed | “Not saved yet. Retry when connected.” |
| AI uncertain | Labeled suggestion, editable or dismissible |

Avoid verdict colors for AI output; colors indicate workflow state only.

## Visual and physical direction

Reuse app styles: calm navy/charcoal text, neutral background, cyan/blue action, one prominent capture control, compact checklist progress, legible type, photo cards. ESP-Mosaico is the main physical interface: officer speaks through its onboard microphone, hears Agora through its speaker, sees checklist/status on its touchscreen, and captures evidence using the separate camera module and a physical control. Show an on-device capture acknowledgment and upload state; let the companion report UI provide the larger evidence review. Keep phone/browser fallback available. Use USB power or the back-mount battery for the demo because Wi-Fi + screen + camera can exhaust the small onboard battery quickly. MyBot is optional and not a dependency for the direct Agora firmware path.

## Demo and accessibility

90 seconds: explain delayed notes; start inspection; choose Hygiene; speak while showing Agora transcript; capture photo; edit/confirm; open report and trace evidence; show manual fallback; close on officer-controlled traceability.

Use comfortable touch targets, keyboard and screen-reader labels, voice is never the only input, readable at zoom/narrow widths, and visual/text feedback in addition to audio.

