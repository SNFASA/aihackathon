"""Server-rendered inspection report: every finding next to the photo that supports it."""

from __future__ import annotations

from collections import Counter
from datetime import datetime
from html import escape

from backend.inspections import shop_history

SEV_COLOR = {"low": "#2e7d32", "medium": "#b26a00", "high": "#d84315", "critical": "#c62828"}


def _t(iso: str | None) -> str:
    return datetime.fromisoformat(iso).strftime("%d %b %Y, %H:%M") if iso else "in progress"


def render_report(insp: dict) -> str:
    f_list = insp["findings"]
    sev = Counter(f["severity"] for f in f_list)
    earlier = shop_history(insp["shop_name"], before=insp["started_at"])
    prev_areas = Counter(f["area"] for r in earlier for f in r["findings"])
    repeat = sorted({f["area"] for f in f_list if prev_areas.get(f["area"])})

    insight = (
        f"This shop has {len(earlier)} earlier inspection(s) on record. "
        + (f"Repeated area(s) found again today: {', '.join(repeat)}." if repeat else "No repeated areas today.")
        if earlier else "No earlier inspections of this shop on record."
    )

    rows = []
    for f in f_list:
        photo = (
            f'<a href="{escape(f["photo"])}" target="_blank"><img src="{escape(f["photo"])}" alt="Photo for finding {f["id"]}"></a>'
            if f.get("photo") else '<div class="nophoto">No photo linked</div>'
        )
        rows.append(f"""
      <article class="finding">
        {photo}
        <div>
          <h3>Finding #{f["id"]} · {escape(f["area"].title())}
            <span class="sev" style="background:{SEV_COLOR[f["severity"]]}">{escape(f["severity"])}</span></h3>
          <p>{escape(f["note"])}</p>
          <p class="meta">Recorded {_t(f["created_at"])} · via {escape(f.get("source", "voice"))}
            {f" · photo {_t(f['photo_at'])}" if f.get("photo_at") else ""}</p>
        </div>
      </article>""")

    return f"""<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Inspection report</title>
<style>
  :root {{ color-scheme: light; }}
  body {{ font-family: system-ui, sans-serif; max-width: 860px; margin: 2rem auto; padding: 0 16px; color: #1a1a1a; background: #fff; }}
  header {{ border-bottom: 3px solid #099dfd; padding-bottom: .75rem; margin-bottom: 1rem; }}
  h1 {{ margin: 0 0 .25rem; font-size: 1.6rem; }}
  .stamp {{ display: inline-block; border: 2px solid #b26a00; color: #b26a00; padding: .15rem .6rem; border-radius: .3rem; font-weight: 700; font-size: .8rem; letter-spacing: .05em; }}
  dl {{ display: grid; grid-template-columns: max-content 1fr; gap: .2rem 1rem; margin: .75rem 0; }}
  dt {{ color: #666; }} dd {{ margin: 0; font-weight: 600; }}
  .summary {{ display: flex; gap: .5rem; flex-wrap: wrap; margin: 1rem 0; }}
  .chip {{ background: #f1f4f8; border-radius: 1rem; padding: .25rem .75rem; font-size: .9rem; }}
  .insight {{ background: #eef7ff; border-left: 4px solid #099dfd; padding: .6rem .9rem; border-radius: .3rem; }}
  .finding {{ display: grid; grid-template-columns: 220px 1fr; gap: 1rem; border: 1px solid #e3e3e3; border-radius: .5rem; padding: .75rem; margin: .75rem 0; break-inside: avoid; }}
  .finding img {{ width: 220px; height: 165px; object-fit: cover; border-radius: .3rem; display: block; }}
  .nophoto {{ width: 220px; height: 165px; display: grid; place-items: center; background: #f6f6f6; color: #999; border-radius: .3rem; }}
  .finding h3 {{ margin: 0 0 .4rem; font-size: 1.05rem; }}
  .sev {{ color: #fff; font-size: .75rem; padding: .1rem .5rem; border-radius: .8rem; text-transform: uppercase; margin-left: .4rem; vertical-align: middle; }}
  .meta {{ color: #666; font-size: .85rem; }}
  footer {{ color: #666; font-size: .85rem; margin-top: 2rem; border-top: 1px solid #e3e3e3; padding-top: .75rem; }}
  button {{ font: inherit; padding: .5rem 1rem; border: 0; border-radius: .4rem; background: #099dfd; color: #fff; cursor: pointer; }}
  @media (max-width: 600px) {{ .finding {{ grid-template-columns: 1fr; }} .finding img, .nophoto {{ width: 100%; }} }}
  @media print {{ button {{ display: none; }} }}
</style></head>
<body>
<header>
  <span class="stamp">DRAFT · AWAITING OFFICER REVIEW</span>
  <h1>Shop inspection report</h1>
  <dl>
    <dt>Shop</dt><dd>{escape(insp["shop_name"])}</dd>
    <dt>Licence no.</dt><dd>{escape(insp.get("licence_no") or "not recorded")}</dd>
    <dt>Officer</dt><dd>{escape(insp.get("officer") or "not recorded")}</dd>
    <dt>Started</dt><dd>{_t(insp["started_at"])}</dd>
    <dt>Ended</dt><dd>{_t(insp.get("ended_at"))}</dd>
    <dt>Reference</dt><dd>{escape(insp["id"])}</dd>
  </dl>
  <button onclick="print()">Print / save as PDF</button>
</header>
<div class="summary">
  <span class="chip">{len(f_list)} finding(s)</span>
  <span class="chip">{sum(1 for f in f_list if f.get("photo"))} with photo</span>
  {"".join(f'<span class="chip">{n} {s}</span>' for s, n in sev.items())}
</div>
<p class="insight">{escape(insight)}</p>
<section>{"".join(rows) or "<p>No findings recorded.</p>"}</section>
<footer>Generated automatically at the end of the inspection from the officer's spoken notes and linked photos.
The officer reviews, edits and confirms every finding; this draft makes no compliance decision.</footer>
</body></html>"""
