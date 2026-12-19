"""Wikitext parsing for scripts/wiki-import.py: tables (merged cells expanded), infoboxes, section headings.

Source: Puzzles & Chaos Wiki (https://puzzlesandchaos.wiki.gg), CC BY-SA 4.0.
"""
import re


def clean(s: str) -> str:
    s = re.sub(r"<!--.*?-->", "", s, flags=re.S)
    s = re.sub(r"<ref[^>]*?/>|<ref.*?</ref>", "", s, flags=re.S)
    s = re.sub(r"<br\s*/?>", " / ", s)
    s = re.sub(r"</?(nowiki|span|div|small|big|center|sup|sub|b|i|u|s)[^>]*>", "", s)
    s = re.sub(r"\[\[(?:File|Image):([^|\]]+)[^\]]*\]\]", "", s)  # icons carry no text
    s = re.sub(r"\[\[[^|\]]*\|([^\]]*)\]\]", r"\1", s)
    s = re.sub(r"\[\[([^\]]*)\]\]", r"\1", s)
    s = re.sub(r"\[https?://\S+ ([^\]]*)\]", r"\1", s)
    s = re.sub(r"\{\{(\d) Stars?\}\}", r"\1★", s)
    s = re.sub(r"\{\{[^{}]*\}\}", "", s)
    s = re.sub(r"'''?", "", s)
    return re.sub(r"\s+", " ", s).strip()


def icon_names(s: str) -> list[str]:
    return [m.strip() for m in re.findall(r"\[\[(?:File|Image):\s*([^|\]]+)", s)]


def split_cells(line: str, sep: str) -> list[str]:
    """Split a table row line on || or !! while ignoring separators inside [[...]] and {{...}}."""
    out, buf, depth, i = [], "", 0, 0
    while i < len(line):
        two = line[i:i + 2]
        if two in ("[[", "{{"): depth += 1; buf += two; i += 2; continue
        if two in ("]]", "}}"): depth = max(0, depth - 1); buf += two; i += 2; continue
        if depth == 0 and two == sep: out.append(buf); buf = ""; i += 2; continue
        buf += line[i]; i += 1
    out.append(buf)
    return out


def cell_attrs(raw: str):
    """'rowspan="2" | 3,000' -> (3,000, rowspan 2, colspan 1). Pipes inside links are not attribute separators."""
    depth, cut = 0, -1
    for i in range(len(raw)):
        if raw[i:i + 2] in ("[[", "{{"): depth += 1
        elif raw[i:i + 2] in ("]]", "}}"): depth -= 1
        elif raw[i] == "|" and depth == 0 and raw[i:i + 2] != "||":
            cut = i; break
    attrs, body = (raw[:cut], raw[cut + 1:]) if cut >= 0 and re.search(r"\w+\s*=", raw[:cut]) else ("", raw)
    rs = int((re.search(r'rowspan\s*=\s*"?(\d+)', attrs) or [0, 1])[1])
    cs = int((re.search(r'colspan\s*=\s*"?(\d+)', attrs) or [0, 1])[1])
    return body, rs, cs


def parse_table(src: str):
    """Returns (header_rows, body_rows) as grids of cleaned strings, with rowspan/colspan expanded."""
    rows, cur, caption = [], None, ""
    for line in src.split("\n")[1:]:
        s = line.strip()
        if s.startswith("|}"): break
        if s.startswith("|+"): caption = clean(s[2:]); continue
        if s.startswith("|-"):
            if cur: rows.append(cur)
            cur = []; continue
        if cur is None: cur = []
        if s.startswith("!"):
            for c in split_cells(s[1:], "!!"): cur.append(("h", c))
        elif s.startswith("|"):
            for c in split_cells(s[1:], "||"): cur.append(("d", c))
        elif cur:  # continuation of previous cell (multi-line content)
            k, c = cur[-1]; cur[-1] = (k, c + " / " + s)
    if cur: rows.append(cur)
    grid, pending = [], {}  # pending[(r, c)] = text carried down by rowspan
    for r, row in enumerate(r for r in rows if r):
        out, c = [], 0
        kinds = []
        for kind, raw in row:
            while (r, c) in pending: t_, k_ = pending.pop((r, c)); out.append(t_); kinds.append(k_); c += 1
            body, rs, cs = cell_attrs(raw)
            txt = clean(body) or ("/".join(n.rsplit(".", 1)[0] for n in icon_names(body)) if icon_names(body) else "")
            for k in range(cs):
                out.append(txt); kinds.append(kind)
                for d in range(1, rs): pending[(r + d, c)] = (txt, kind)
                c += 1
        while (r, c) in pending: t_, k_ = pending.pop((r, c)); out.append(t_); kinds.append(k_); c += 1
        grid.append((out, all(k == "h" for k in kinds)))
    header = [g for g, h in grid if h]
    body = []
    for g in (g for g, h in grid if not h):
        if body and len(body[-1]) == len(g) and g[0] == body[-1][0]:
            diff = [i for i in range(len(g)) if g[i] != body[-1][i]]
            if len(diff) == 1:
                i = diff[0]; body[-1][i] = body[-1][i] + "; " + g[i]; continue
        body.append(list(g))
    return caption, header, body


def flat_header(header: list[list[str]]) -> list[str]:
    if not header: return []
    w = max(len(h) for h in header)
    cols = []
    for i in range(w):
        parts = []
        for h in header:
            v = h[i] if i < len(h) else ""
            if v and (not parts or parts[-1] != v): parts.append(v)
        cols.append(" / ".join(parts))
    return cols


def infobox(text: str, name: str) -> dict:
    m = re.search(r"\{\{\s*" + name + r"\s*\|", text)
    if not m: return {}
    i, depth = m.start(), 0
    for j in range(i, len(text) - 1):
        if text[j:j + 2] == "{{": depth += 1
        elif text[j:j + 2] == "}}":
            depth -= 1
            if depth == 0: body = text[m.end():j]; break
    else: return {}
    out = {}
    for part in split_cells(body.replace("|", "||"), "||"):
        if "=" in part:
            k, v = part.split("=", 1)
            out[k.strip()] = clean(v) or "/".join(n.rsplit(".", 1)[0] for n in icon_names(v))
            if k.strip() == "stars": out["stars"] = str(len(re.findall(r"Star\d?\.png", v)) or clean(v))
    return out


def sections_and_tables(text: str):
    """Yield (section path, table source) for each {| ... |} (nested tables are skipped as cells)."""
    path, i, lines = [], 0, text.split("\n")
    while i < len(lines):
        ln = lines[i]
        h = re.match(r"^(=+)\s*(.*?)\s*=+\s*$", ln)
        if h:
            lvl = len(h[1]); path = path[: lvl - 2] + [clean(h[2])]
        if ln.strip().startswith("{|"):
            depth, j = 0, i
            while j < len(lines):
                s = lines[j].strip()
                if s.startswith("{|"): depth += 1
                if s.startswith("|}"):
                    depth -= 1
                    if depth == 0: break
                j += 1
            yield " > ".join(path), "\n".join(lines[i:j + 1])
            i = j
        i += 1

