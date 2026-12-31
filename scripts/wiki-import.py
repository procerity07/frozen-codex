"""Imports reference data from the Puzzles & Chaos Wiki into src/data/seed/wikiReference.ts.

    python3 scripts/wiki-import.py                  # everything
    python3 scripts/wiki-import.py wiki-skins ...   # only these guides; the rest of the file stays as it is

Fetches every article through the wiki's own API, then writes:
  - wikiHeroStats / wikiRageRegen: per-hero values, used in heroes.ts only where the app has none
  - wikiGuides: one library guide per topic the app has no screen for, all in the same layout

Everything it writes is marked as wiki data that has not been checked in-game. The wiki is licensed
CC BY-SA 4.0 (https://puzzlesandchaos.wiki.gg), so every guide credits it.
"""
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from datetime import date, datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from wiki_parse import clean, flat_header, parse_table, sections_and_tables  # noqa: E402

API = "https://puzzlesandchaos.wiki.gg/api.php"
SITE = "https://puzzlesandchaos.wiki.gg"
UA = "frozen-codex-wiki-import/1.0"
OUT = Path(__file__).parent.parent / "src" / "data" / "seed" / "wikiReference.ts"

# One guide per topic. pages: wiki page -> sections to keep (None = all). Building effects are collected separately.
TOPICS = [
    {"id": "wiki-troops", "title": "Troops and Training", "tagline": "Troop types, tiers, training costs and camp upgrades",
     "pages": {"Troop": None, "Training Grounds": None, "Infantry": ["Tiers"], "Archer": ["Tiers"], "Cavalry": ["Tiers"], "Vehicle": ["Tiers"]}},
    {"id": "wiki-troop-boosts", "title": "Troop Capacity, Rally Size and Attributes", "tagline": "Which heroes, curios and skins raise troop capacity, rally size and troop attributes",
     "pages": {"Troop Capacity": None, "Rally Size": None, "Troop Attributes": None}},
    {"id": "wiki-building-effects", "title": "Building Details", "tagline": "Upgrade effects, unlocks, shops and rewards for each building",
     "pages": "BUILDING_EFFECTS"},
    {"id": "wiki-monsters", "title": "Monsters and Monster Dens", "tagline": "Monster stats, stamina costs, den availability and rewards",
     "pages": {"Monster": None, "Monster Den": None}},
    {"id": "wiki-hero-level-up", "title": "Hero Level-Up and Specialty", "tagline": "Costs to level a hero and Hero Specialty patterns",
     "pages": {"Hero level up": None, "Hero Specialty": None}},
    {"id": "wiki-vip-lord", "title": "VIP and Lord Levels", "tagline": "What each VIP level unlocks, Lord levels and avatar frames",
     "pages": {"VIP Level": None, "Lord": None}},
    {"id": "wiki-achievements", "title": "Achievements and Daily Quests", "tagline": "Achievement tiers and daily quest rewards",
     "pages": {"Achievements": None, "Daily Quest": None}},
    {"id": "wiki-new-player", "title": "New Player Progression", "tagline": "Chapters, the New Player Event and Path of Redemption",
     "pages": {"New Player Progression": None}},
    {"id": "wiki-extreme-challenge", "title": "Extreme Challenge", "tagline": "Mesdi Portal Extreme Challenge levels, restrictions and rewards",
     "pages": {"Extreme Challenge": None}},
    {"id": "wiki-items", "title": "Items and Hero Cards", "tagline": "Every item by bag tab, and hero cards and shards",
     "pages": {"Items": None, "Hero Cards": None}},
    {"id": "wiki-refinement", "title": "Refinement and Enhancement Master", "tagline": "Refinement Crest costs and troop bonuses for gear, runes, totems, draconic stones and glory, plus Enhancement Master",
     "pages": {"Refinement": None, "Gear": ["Gear Enhancement Master", "Gear Refinement"], "Rune": ["Rune Enhancement Master", "Rune Refinement"], "Totem": ["Totem Enhancement Master", "Totem Refinement"], "Draconic Stone": ["Draconic Stone Refinement", "Shard Worth"], "Glory Level": ["Glory Refinement"]}},
    {"id": "wiki-resource-sites", "title": "Resource Sites", "tagline": "Castle resource site costs and output, gathering heroes and avoiding attacks",
     "pages": {"Castle Resource Sites": None, "Resource Sites": None}},
    {"id": "wiki-skins", "title": "Hero, Castle and March Skins", "tagline": "What each skin adds, its stars, and where it comes from",
     "pages": {"Hero Skin": ["Overview"], "Map Appearance": ["Castle Skin", "March"]}, "merge": True},
    {"id": "wiki-limited-events", "title": "Horcrux, Valiant Conquest and Chaos Descends", "tagline": "How points work and the rewards in these limited events",
     "pages": {"Horcrux": None, "Valiant Conquest": None, "Vengeful Chaos Descends": None}},
]
# Footnotes under a wiki table that the table needs to make sense.
NOTES = {
    "Nursery Greenhouse · Cellar · Level up": "Archer crops raise Archer damage against Cavalry, Cavalry crops raise Cavalry damage against Infantry, "
                                              "and Infantry crops raise Infantry damage against Archers.",
}
CHARGE = {"very fast": "Very Fast", "fast": "Fast", "medium": "Medium", "slow": "Slow"}


def api(**p):
    p.update(format="json", formatversion="2")
    req = urllib.request.Request(API, data=urllib.parse.urlencode(p).encode(), headers={"User-Agent": UA})
    time.sleep(0.5)  # be gentle with the wiki
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def fetch_pages() -> dict:
    titles, cont = [], {}
    while True:
        d = api(action="query", list="allpages", aplimit="500", apnamespace="0", apfilterredir="nonredirects", **cont)
        titles += [p["title"] for p in d["query"]["allpages"]]
        if "continue" not in d:
            break
        cont = d["continue"]
    pages = {}
    for i in range(0, len(titles), 50):
        d = api(action="query", prop="revisions|categories", rvprop="content|timestamp", rvslots="main", cllimit="max",
                titles="|".join(titles[i:i + 50]))
        for p in d["query"]["pages"]:
            rv = (p.get("revisions") or [{}])[0]
            pages[p["title"]] = {"text": rv.get("slots", {}).get("main", {}).get("content", ""), "ts": rv.get("timestamp", ""),
                                 "cats": [c["title"].split(":", 1)[1] for c in p.get("categories", [])]}
    return pages


def tables(text: str):
    for sec, src in sections_and_tables(text):
        cap, header, body = parse_table(src)
        if body:
            yield sec, flat_header(header), body


def is_cost_table(cols) -> bool:
    return bool(cols) and cols[0].lower().startswith(("level", "camp level")) and any("time" in c.lower() for c in cols)


def tidy(cols, rows):
    """Drop columns and rows that are empty everywhere, and pad rows to the header width."""
    width = max([len(cols)] + [len(r) for r in rows])
    cols = (cols + [""] * width)[:width]
    rows = [(r + [""] * width)[:width] for r in rows if any(c.strip() for c in r)]
    keep = [i for i in range(width) if cols[i].strip() or any(r[i].strip() for r in rows)]
    return [cols[i] for i in keep], [[r[i] for i in keep] for r in rows]


def merge_repeats(cols, rows):
    """Join columns that share a header into one, each value once (a cell spanning two columns is read twice)."""
    names = list(dict.fromkeys(cols))
    at = [[i for i, c in enumerate(cols) if c == n] for n in names]
    return names, [[" · ".join(dict.fromkeys(r[i] for i in idx if r[i].strip())) for idx in at] for r in rows]


def day(ts: str) -> str:
    return ts[:10] if ts else ""


def long_date(d: date) -> str:
    return f"{d.day} {d.strftime('%B %Y')}"


def build_guide(topic, sections, sources, fetched: date):
    about = [
        {"note": "These tables are copied from the community Puzzles & Chaos Wiki and have not been checked in-game by Frozen Codex. "
                 "Values can differ by realm and change with game updates. If a screenshot from the game shows something different, the game is right.",
         "title": "Wiki data, not yet checked in-game"},
        {"table": [["Wiki page", "Last edited"]] + [[name, ts] for name, ts in sources]},
    ]
    return {
        "id": topic["id"],
        "title": topic["title"],
        "summary": f"{topic['tagline']} · Puzzles & Chaos Wiki",
        "doc": {
            "kicker": "Wiki Reference",
            "subtitle": "Community Wiki Data",
            "tagline": topic["tagline"],
            "author": "Puzzles & Chaos Wiki",
            "updated": long_date(fetched),
            "footer": f"Copied from the Puzzles & Chaos Wiki ({SITE.split('//')[1]}) on {long_date(fetched)}, licensed CC BY-SA 4.0. "
                      "Not checked in-game by Frozen Codex: check the live game before spending something you cannot get back.",
        },
        "sections": [{"heading": "About this data", "points": [], "blocks": about}] + sections,
    }


def topic_sections(topic, P):
    sections, sources = [], []
    if topic["pages"] == "BUILDING_EFFECTS":
        plan = {t: None for t, v in sorted(P.items()) if "Buildings" in v["cats"] and t != "Buildings"}
        want = lambda cols: not is_cost_table(cols)  # noqa: E731
    else:
        plan, want = topic["pages"], (lambda cols: True)
    for page, only in plan.items():
        if page not in P:
            print(f"  ! {topic['id']}: wiki page '{page}' not found", file=sys.stderr)
            continue
        found = False
        for sec, cols, rows in tables(P[page]["text"]):
            if only is not None and not any(part in only for part in sec.split(" > ")):
                continue
            if not want(cols):
                continue
            cols, rows = tidy(cols, rows)
            if not rows:
                continue
            if topic.get("merge"):
                cols, rows = merge_repeats(cols, rows)
            cols = [c.replace(" / / ", " / ") for c in cols]
            found = True
            # The full heading path, so sections with the same last heading stay distinguishable.
            heading = " · ".join([page] + [s for s in sec.split(" > ") if s and s != page])
            block = {"table": [cols] + rows} if any(cols) else {"table": rows}
            if heading in NOTES:
                sections.append({"heading": heading, "points": [], "blocks": [{"note": NOTES[heading], "title": "About the damage bonus"}]})
            if sections and sections[-1]["heading"] == heading:
                sections[-1]["blocks"].append(block)  # several tables under one heading: one section
            else:
                sections.append({"heading": heading, "points": [], "blocks": [block]})
        if found:
            sources.append((page, day(P[page]["ts"])))
    return sections, sources


def hero_values(P):
    stats, rage = {}, {}
    for sec, cols, rows in tables(P["Heroes"]["text"]):
        low = [c.lower() for c in cols]
        if {"hero", "atk", "def", "hp"} <= set(low):
            for r in rows:
                d = dict(zip(low, r))
                vals = [d.get(k, "").replace(",", "") for k in ("atk", "def", "hp")]
                if all(re.fullmatch(r"\d+", v) for v in vals):
                    stats[d["hero"]] = {"atk": int(vals[0]), "def": int(vals[1]), "hp": int(vals[2])}
    for t, v in P.items():
        if "Heroes" not in v["cats"]:
            continue
        m = re.search(r"\|\s*rage_regen\s*=\s*([^|}\n]+)", v["text"])
        if m and clean(m[1]).lower() in CHARGE:
            rage[t] = CHARGE[clean(m[1]).lower()]
    return dict(sorted(stats.items())), dict(sorted(rage.items()))


def update_only(ids):
    """Rebuild the named guides and leave everything else in the file untouched."""
    text = OUT.read_text()
    head, body = text.split("export const wikiGuides: Guide[] = ")
    guides = {g["id"]: g for g in json.loads(body.rstrip().rstrip(";"))}
    P, today = fetch_pages(), datetime.now(timezone.utc).date()
    for topic in TOPICS:
        if topic["id"] in ids:
            guides[topic["id"]] = build_guide(topic, *topic_sections(topic, P), today)
    ordered = [guides[t["id"]] for t in TOPICS if t["id"] in guides]
    OUT.write_text(head + "export const wikiGuides: Guide[] = " + json.dumps(ordered, ensure_ascii=False, indent=1) + ";\n")
    print("Updated " + ", ".join(ids))


def main():
    if len(sys.argv) > 1:
        return update_only(sys.argv[1:])
    print("Fetching the wiki…")
    P = fetch_pages()
    fetched = datetime.now(timezone.utc).date()
    print(f"  {len(P)} articles")
    stats, rage = hero_values(P)
    guides = []
    for topic in TOPICS:
        sections, sources = topic_sections(topic, P)
        if not sections:
            print(f"  ! {topic['id']}: no tables found, skipped", file=sys.stderr)
            continue
        guides.append(build_guide(topic, sections, sources, fetched))
        print(f"  {topic['id']}: {len(sections)} sections from {len(sources)} pages")
    js = lambda v: json.dumps(v, ensure_ascii=False, indent=1)  # noqa: E731
    OUT.write_text(f"""/**
 * Reference data from the community Puzzles & Chaos Wiki ({SITE}), fetched {fetched.isoformat()}. Licensed CC BY-SA 4.0.
 * Generated by scripts/wiki-import.py: edit by re-running it rather than by hand. Not checked in-game.
 */
import type {{ ChargeSpeed, Guide }} from '@/types/game';

export const WIKI_FETCHED = '{fetched.isoformat()}';
export const WIKI_SOURCE = '{SITE}';

/** Base ATK/DEF/HP from the wiki's Heroes table (no hero level stated). Used only for heroes with no other source. */
export const wikiHeroStats: Record<string, {{ atk: number; def: number; hp: number }}> = {js(stats)};

/** Rage Regen from each hero's wiki infobox. Used only where the app has no value. */
export const wikiRageRegen: Record<string, ChargeSpeed> = {js(rage)};

/** Library guides for topics the app has no screen for, all in the same Wiki Reference layout. */
export const wikiGuides: Guide[] = {js(guides)};
""")
    print(f"Wrote {OUT.relative_to(OUT.parent.parent.parent.parent)}: {len(stats)} hero stats, {len(rage)} rage values, {len(guides)} guides")


if __name__ == "__main__":
    main()
