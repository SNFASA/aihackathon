"""Seed SAMPLE inspection history so the dashboard has trends to show in the demo.

Run:  .venv\\Scripts\\python -m backend.seed          (adds sample data if the store is empty)
      .venv\\Scripts\\python -m backend.seed --reset  (wipes data/inspections.json first)

Every seeded record has "sample": true. Say so in the demo video.
"""

from __future__ import annotations

import random
import sys
import uuid
from datetime import datetime, timedelta

from backend import inspections as db

SHOPS = [
    ("Restoran Seri Maju", "DBKL-F-20931"), ("Kedai Runcit Ah Seng", "DBKL-R-11872"),
    ("Mamak Corner 24J", "DBKL-F-30457"), ("Kopitiam Lama", "DBKL-F-18820"),
    ("Salon Cantik Jaya", "DBKL-S-09311"), ("Nasi Kandar Pelita Baru", "DBKL-F-27765"),
    ("Kedai Telefon Gadget Hub", "DBKL-R-15502"), ("Bakeri Roti Panas", "DBKL-F-22148"),
]
NOTES = {
    "hygiene": [
        ("grease build-up near the kitchen drain", "high"), ("raw meat stored above cooked food in the chiller", "critical"),
        ("food handlers not wearing hair covering", "medium"), ("rubbish bin without a lid at the prep area", "medium"),
        ("signs of cockroaches behind the stove", "critical"), ("hand-wash sink has no soap", "high"),
        ("floor wet and slippery at the kitchen entrance", "medium"),
    ],
    "licence": [
        ("business licence not displayed at the counter", "medium"), ("licence displayed has expired", "high"),
        ("food handler typhoid vaccination cards missing for two staff", "high"), ("licence name does not match the signboard name", "low"),
    ],
    "signboard": [
        ("signboard missing Bahasa Malaysia text", "low"), ("signboard larger than the approved size", "low"),
        ("signboard bracket is loose above the walkway", "critical"), ("signboard installed without a permit sticker", "medium"),
    ],
}
# shops that keep repeating the same problem, so "recurring issues" has something real to show
REPEAT = {"Restoran Seri Maju": "hygiene", "Mamak Corner 24J": "hygiene", "Kedai Runcit Ah Seng": "licence", "Salon Cantik Jaya": "signboard"}


def build(n: int = 34, seed: int = 7) -> list[dict]:
    rnd = random.Random(seed)
    now = datetime.now().replace(second=0, microsecond=0)
    rows = []
    for i in range(n):
        shop, lic = rnd.choice(SHOPS)
        start = now - timedelta(days=rnd.uniform(1, 54), hours=rnd.uniform(0, 6))
        start = start.replace(hour=rnd.randint(9, 16))
        findings = []
        areas = [REPEAT[shop]] if shop in REPEAT and rnd.random() < 0.8 else []
        areas += rnd.sample(list(NOTES), k=rnd.randint(0, 2))
        for j, area in enumerate(areas, 1):
            note, sev = rnd.choice(NOTES[area])
            if sev == "critical" and rnd.random() < 0.5:
                sev = "high"  # keep criticals rare
            t = start + timedelta(minutes=4 * j)
            findings.append({"id": j, "area": area, "severity": sev, "note": note, "source": "voice",
                             "photo": None, "created_at": t.isoformat(timespec="seconds")})
        rows.append({"id": uuid.uuid4().hex[:8], "shop_name": shop, "licence_no": lic, "officer": rnd.choice(["Pn. Aina", "En. Hafiz", "Cik Mei Ling"]),
                     "started_at": start.isoformat(timespec="seconds"),
                     "ended_at": (start + timedelta(minutes=25)).isoformat(timespec="seconds"),
                     "findings": findings, "sample": True})
    return rows


if __name__ == "__main__":
    reset = "--reset" in sys.argv
    existing = [] if reset else db._load()
    if existing and not reset:
        print(f"Store already has {len(existing)} inspections; use --reset to replace them.")
        sys.exit(0)
    rows = build()
    db._save(rows)
    print(f"Seeded {len(rows)} sample inspections with {sum(len(r['findings']) for r in rows)} findings into {db.DB_FILE}")
