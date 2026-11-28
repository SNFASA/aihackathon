# ShopCheck Copilot — TRD

**Status:** Local pilot implemented with database-backed officer flow. **Pending:** Agora transcript persistence, Mosaico integration, and production hardening.

## Baseline and architecture

Repo uses Next.js App Router, React/TypeScript, Agora RTC/RTM, managed Conversational AI, and transcript toolkit. Existing API routes mint tokens, invite agents, and stop sessions. Preserve combined RTC+RTM tokens, server-only App Certificate, StrictMode-safe RTC lifecycle, and transcript UID normalization.

Target: phone/PWA uses RTC audio with Agora Conversational AI and RTM for transcript/state. Next.js APIs handle identity, inspections, findings, and evidence metadata. Relational DB stores records; private object storage holds images. Optional vision runs server-side. Optional hardware uses a verified bridge. Agora is transport, not durable storage.

The local pilot includes auth, generic category findings, private photo storage, and report screens.

## Interfaces/data

Proposed routes: POST /api/inspections; GET /api/inspections/:id; POST /api/inspections/:id/evidence; POST /api/inspections/:id/findings; PATCH /api/findings/:id; POST /api/findings/:id/confirm; POST /api/inspections/:id/finalize. Mutations require authentication, authorization, validation, and size limits.

Entities: Inspection (shop, location, visit time, status, creator); Finding (inspection, category, raw transcript, draft/confirmed text, status, author and timestamps); Evidence (inspection/finding refs, private object key, MIME, size, checksum and times); AuditEvent (actor, action, entity, time). Evidence links use explicit finding IDs. Photo bytes are served from private MinIO through authenticated API routes.

## Agora/device contract

Keep credentials server-side. RTC carries live audio; RTM/toolkit carries transcript/state/metrics/errors. Transcript is editable draft, never confirmation. Link a photo only on explicit capture action; never infer from timing. Do not send image bytes over RTM. Preserve agent-stop, RTM logout, and hook-owned RTC cleanup.

ESP-Mosaico is the target physical endpoint. Its Core Unit provides microphone, speaker, touchscreen, and buttons; the camera is a separate expansion module fitted to the left slot (the current kit includes the module). Espressif’s esp-webrtc-solution has an Agora demo path for ESP32-S31/Mosaico: use device firmware for live voice media and the Next.js server for agent/session control and inspection APIs. Confirm the chosen demo’s signaling/session contract before wiring it to the existing browser-oriented routes.

Implement camera capture on the device and upload the resulting image through an authenticated HTTPS endpoint or short-lived signed upload URL. Associate it to an active finding through an explicit capture event/evidence ID, receive an upload acknowledgment, and show a preview before confirmation. RTM/WebRTC is for real-time media/events, not photo persistence. MyBot/BotStation is not needed for this direct ESP-IDF/WebRTC approach; evaluate it separately only if a concrete tool/device workflow requires it.

Plan power for an inspection demo: the vendor FAQ reports roughly five minutes when Wi-Fi, display, and camera are active on the small built-in battery. Use external USB power or the back-mount battery module for a reliable demo.

## Vision, security, failure behavior

Optional vision returns structured caption/visible_text/uncertainty/limitations, never enforcement verdict. Keep suggestions distinct from transcript and officer text; failure is non-fatal.

Before real data add authentication, per-inspection access control, private storage, short-lived URLs, type/size limits, EXIF minimization, retention/deletion/backups, rate limits, and safe logs. Never log images, credentials, tokens, or full transcripts. Define encrypted offline drafts before promising offline mode.

Agent unavailable → manual path. Transcript missing → type. Upload/save fails → retain draft and retry; do not claim saved. Vision fails → continue. Device disconnects → phone fallback.

## Delivery and acceptance

1. Agora transcript-to-draft integration.
2. Mosaico voice/camera bridge verification.
3. Approved checklist, retention, account management, and production security hardening.
4. Optional vision suggestions.
5. Separate Mosaico and MyBot compatibility spikes.
6. Security/retention/audit hardening.

Confirmed finding must reference inspection and capture/confirmation times. Linked photo previews after reload. Transcript stays editable. No photo bytes or long-lived secrets via RTM/client. Manual path works without Agora/vision.

