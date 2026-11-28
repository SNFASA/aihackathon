# ShopCheck Copilot — FRD

**Status:** Local officer workflow implemented; transcript and device integrations remain planned. **Language:** English. **Working generic categories:** License, Hygiene, Signboard, Other. **User:** City council shop inspector. **Goal:** Capture inspection evidence and findings during a visit, with each finding linked to its photo.

## Problem and principles

Officers inspect licenses, hygiene, and signboards, then may write reports later from memory. This risks omissions and lost photo context. ShopCheck combines spoken observation, photo, and checklist entry. Principles: capture in the moment; evidence is first-class; AI stays draft; manual fallback exists; minimize and protect data.

## Users and flow

Inspector starts visit, selects shop/date and category, speaks, takes a photo, reviews the transcript/draft, edits or confirms, then reviews/exports the report. A supervisor needs to see what was observed, when, and which evidence supports it, while distinguishing AI suggestions from officer-confirmed text.

## Requirements

| ID | Requirement | Priority | Acceptance |
| --- | --- | --- | --- |
| FR-01 | Create inspection | Must | Shop reference/date save without voice |
| FR-02 | Voice observation | Must | Speech becomes editable text or explicit error |
| FR-03 | Evidence linkage | Must | Photo attaches to correct finding and persists after reload |
| FR-04 | Officer confirmation | Must | AI output stays draft until confirmed |
| FR-05 | Categories | Must | Select License, Hygiene, Signboard, or Other |
| FR-06 | Manual fallback | Must | Note/photo flow works without voice AI |
| FR-07 | Contextual review | Must | Text, category, time, and photo are shown together |
| FR-08 | Report | Must | Visit details and confirmed findings/evidence included |
| FR-09 | Status feedback | Must | Listening, processing, disconnect, save failure visible |
| FR-10 | Safe AI | Must | Suggestions labeled; no automatic enforcement verdict |
| FR-11 | Photo suggestions | Should | Optional caption/text suggestion editable/rejectable |
| FR-12 | ESP-Mosaico physical workflow | Must | Mosaico microphone/speaker handle Agora voice; camera capture becomes evidence on the active finding and can be reviewed on its touchscreen or companion report UI |
| FR-13 | PDF | Could | Download report with evidence references |

## Quality and scope

Show save failure and preserve recoverable drafts. Provide immediate capture/upload feedback, large outdoor-readable controls, and non-voice access. Real deployment needs hardened authentication, per-inspection authorization, audit, and retention/deletion policy. Preserve raw transcript, edited text, and confirmed text separately.

Out of scope: legal/compliance verdicts, face recognition, replacing official policy, multi-agency case management, unverified MyBot/Mosaico compatibility.

## Success and judging

Demo one voice → photo → confirm → report loop. Physical AI 25%: ESP-Mosaico camera, physical controls, and evidence workflow. Agora 15%: live voice/transcript. Reliability 15%: confirmation/save/retry/fallback. Innovation 15%: voice plus physical evidence. Social impact 15%: less lost detail. Presentation 15%: coherent live story and report.

## Brainstorm decisions

Which checklist/languages? Is MyBot the agent host or configuration tool? Does it expose custom events, transcript, and tools? Can Mosaico bridge capture reliably? Which identity/storage/retention/export plan fits a pilot?

