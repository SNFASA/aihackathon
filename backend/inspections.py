"""Inspection records: findings linked to photos, stats for the dashboard, critical alerts.

Storage is a single JSON file plus a photos folder under data/ (git-ignored). Good enough for a demo.

Endpoints (all under /api)
  POST /inspections                      {shop_name, licence_no?, officer?} -> new inspection
  GET  /inspections                      list (newest first)
  GET  /inspections/{id}                 one inspection with findings
  POST /inspections/{id}/findings        {area, severity, note, source?} -> saved finding
  POST /inspections/{id}/photo           raw JPEG/PNG body; ?finding_id= else latest finding without a photo
  POST /inspections/{id}/end             mark finished
  GET  /stats                            KPIs, by-area, by-severity, weekly trend, recurring issues, alerts
  GET  /alerts?since=<iso>               critical findings (newest first)
`{id}` may be "current" = the most recent inspection that has not ended (handy for device firmware).
"""

from __future__ import annotations

import json
import re
import threading
import uuid
from collections import Counter, defaultdict
from datetime import datetime, timedelta
from pathlib import Path
from typing import Literal

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
PHOTO_DIR = DATA_DIR / "photos"
DB_FILE = DATA_DIR / "inspections.json"
PHOTO_DIR.mkdir(parents=True, exist_ok=True)

AREAS = ("licence", "hygiene", "signboard")
SEVERITIES = ("low", "medium", "high", "critical")
Area = Literal["licence", "hygiene", "signboard"]
Severity = Literal["low", "medium", "high", "critical"]

_lock = threading.Lock()
router = APIRouter(prefix="/api")


# ---------- storage ----------
def _load() -> list[dict]:
    if not DB_FILE.exists():
        return []
    return json.loads(DB_FILE.read_text(encoding="utf-8"))


def _save(rows: list[dict]) -> None:
    tmp = DB_FILE.with_suffix(".tmp")
    tmp.write_text(json.dumps(rows, indent=1, ensure_ascii=False), encoding="utf-8")
    tmp.replace(DB_FILE)


def _now() -> str:
    return datetime.now().isoformat(timespec="seconds")


def _find(rows: list[dict], insp_id: str) -> dict:
    if insp_id == "current":
        active = [r for r in rows if not r.get("ended_at")]
        if not active:
            raise HTTPException(404, "No active inspection")
        return max(active, key=lambda r: r["started_at"])
    for r in rows:
        if r["id"] == insp_id:
            return r
    raise HTTPException(404, "Unknown inspection id")


def get_inspection(insp_id: str) -> dict:
    with _lock:
        return _find(_load(), insp_id)


def all_inspections() -> list[dict]:
    with _lock:
        return sorted(_load(), key=lambda r: r["started_at"], reverse=True)


# ---------- spoken draft parsing ----------
# The agent prompt asks the agent to read back every draft as:
#   "Draft note. Area: hygiene. Severity: high. Observation: grease near the kitchen drain."
_DRAFT_RE = re.compile(
    r"Area:\s*(?P<area>licen[cs]e|hygiene|signboard)s?\W+"
    r"Severity:\s*(?P<severity>low|medium|high|critical)\W+"
    r"Observation:\s*(?P<note>.+?)(?:\s*(?:Please confirm|Shall I|Is that|Do you|Would you)\b.*)?$",
    re.IGNORECASE | re.DOTALL,
)


def parse_drafts(history_contents: list[dict]) -> list[dict]:
    """Extract structured draft notes from the agent's spoken turns."""
    drafts = []
    for i, turn in enumerate(history_contents):
        if turn.get("role") != "assistant":
            continue
        m = _DRAFT_RE.search(turn.get("content") or "")
        if not m:
            continue
        area = m["area"].lower().replace("license", "licence")
        drafts.append(
            {
                "turn": i,
                "area": area,
                "severity": m["severity"].lower(),
                "note": m["note"].strip().rstrip("."),
            }
        )
    return drafts


# ---------- API ----------
class NewInspection(BaseModel):
    shop_name: str
    licence_no: str | None = None
    officer: str | None = None


class NewFinding(BaseModel):
    area: Area
    severity: Severity
    note: str
    source: Literal["voice", "manual"] = "voice"


@router.post("/inspections")
def create_inspection(req: NewInspection) -> dict:
    row = {
        "id": uuid.uuid4().hex[:8],
        "shop_name": req.shop_name.strip(),
        "licence_no": (req.licence_no or "").strip() or None,
        "officer": (req.officer or "").strip() or None,
        "started_at": _now(),
        "ended_at": None,
        "findings": [],
    }
    with _lock:
        rows = _load()
        rows.append(row)
        _save(rows)
    return row


@router.get("/inspections")
def list_inspections() -> list[dict]:
    return all_inspections()


@router.get("/inspections/{insp_id}")
def read_inspection(insp_id: str) -> dict:
    return get_inspection(insp_id)


@router.post("/inspections/{insp_id}/findings")
def add_finding(insp_id: str, req: NewFinding) -> dict:
    with _lock:
        rows = _load()
        insp = _find(rows, insp_id)
        finding = {
            "id": len(insp["findings"]) + 1,
            "area": req.area,
            "severity": req.severity,
            "note": req.note.strip(),
            "source": req.source,
            "photo": None,
            "created_at": _now(),
        }
        insp["findings"].append(finding)
        _save(rows)
    return {"inspection_id": insp["id"], **finding}


@router.post("/inspections/{insp_id}/photo")
async def add_photo(insp_id: str, request: Request, finding_id: int | None = None) -> dict:
    body = await request.body()
    if not body:
        raise HTTPException(400, "Empty body: send the JPEG/PNG bytes as the request body")
    ext = "png" if body[:4] == b"\x89PNG" else "jpg"
    with _lock:
        rows = _load()
        insp = _find(rows, insp_id)
        if finding_id is None:
            pending = [f for f in insp["findings"] if not f["photo"]]
            if not pending:
                raise HTTPException(409, "No finding without a photo; record the finding first")
            finding = pending[-1]
        else:
            finding = next((f for f in insp["findings"] if f["id"] == finding_id), None)
            if finding is None:
                raise HTTPException(404, "Unknown finding id")
        name = f"{insp['id']}-{finding['id']}-{uuid.uuid4().hex[:6]}.{ext}"
        (PHOTO_DIR / name).write_bytes(body)
        finding["photo"] = f"/photos/{name}"
        finding["photo_at"] = _now()
        _save(rows)
    return {"inspection_id": insp["id"], "finding_id": finding["id"], "photo": finding["photo"]}


@router.post("/inspections/{insp_id}/end")
def end_inspection(insp_id: str) -> dict:
    with _lock:
        rows = _load()
        insp = _find(rows, insp_id)
        insp["ended_at"] = insp.get("ended_at") or _now()
        _save(rows)
    return insp


def shop_history(shop_name: str, before: str | None = None) -> list[dict]:
    """Earlier inspections of the same shop (case-insensitive name match)."""
    key = shop_name.strip().lower()
    return [
        r for r in all_inspections()
        if r["shop_name"].strip().lower() == key and (before is None or r["started_at"] < before)
    ]


@router.get("/alerts")
def alerts(since: str | None = None) -> list[dict]:
    out = []
    for insp in all_inspections():
        for f in insp["findings"]:
            if f["severity"] == "critical" and (since is None or f["created_at"] > since):
                out.append({"inspection_id": insp["id"], "shop_name": insp["shop_name"], **f})
    return sorted(out, key=lambda a: a["created_at"], reverse=True)


@router.get("/stats")
def stats() -> dict:
    rows = all_inspections()
    findings = [(r, f) for r in rows for f in r["findings"]]
    by_area = Counter(f["area"] for _, f in findings)
    by_sev = Counter(f["severity"] for _, f in findings)

    # weekly trend: last 8 weeks, findings per area per week (week starts Monday)
    today = datetime.now().date()
    week0 = today - timedelta(days=today.weekday()) - timedelta(weeks=7)
    weeks = [week0 + timedelta(weeks=i) for i in range(8)]
    trend = {a: [0] * 8 for a in AREAS}
    for _, f in findings:
        d = datetime.fromisoformat(f["created_at"]).date()
        idx = (d - week0).days // 7
        if 0 <= idx < 8:
            trend[f["area"]][idx] += 1

    # recurring: same shop + same area found in 2+ separate inspections
    seen: dict[tuple[str, str], set[str]] = defaultdict(set)
    last: dict[tuple[str, str], str] = {}
    for r, f in findings:
        k = (r["shop_name"], f["area"])
        seen[k].add(r["id"])
        last[k] = max(last.get(k, ""), f["created_at"])
    recurring = sorted(
        ({"shop_name": s, "area": a, "inspections": len(ids), "last_seen": last[(s, a)]}
         for (s, a), ids in seen.items() if len(ids) >= 2),
        key=lambda x: (-x["inspections"], x["shop_name"]),
    )

    live = [f for r, f in findings if not r.get("sample")]  # sample history has no photos
    photos = sum(1 for f in live if f["photo"])
    return {
        "generated_at": _now(),
        "kpis": {
            "inspections": len(rows),
            "active": sum(1 for r in rows if not r.get("ended_at")),
            "findings": len(findings),
            "critical": by_sev.get("critical", 0),
            "photo_linked_pct": round(100 * photos / len(live)) if live else 0,
            "shops": len({r["shop_name"].lower() for r in rows}),
        },
        "by_area": {a: by_area.get(a, 0) for a in AREAS},
        "by_severity": {s: by_sev.get(s, 0) for s in SEVERITIES},
        "trend": {"weeks": [w.isoformat() for w in weeks], "series": trend},
        "recurring": recurring[:10],
        "alerts": alerts()[:8],
        "recent": [
            {k: r[k] for k in ("id", "shop_name", "started_at", "ended_at")}
            | {"findings": len(r["findings"]), "critical": sum(f["severity"] == "critical" for f in r["findings"])}
            for r in rows[:10]
        ],
    }
