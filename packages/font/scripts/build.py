"""Build Werewolf Dot from src/werewolf-dot.json.

Every glyph is a TrueType composite of one simple glyph, `_dot`. Only `_dot` carries outline variations, so
the weight (dot size) and roundness (square to round dot) axes cost one glyph of gvar data, and the font stays
small however many dots the glyphs have. The grid axis is a COLRv1 layer of unlit dots painted in the text
color at a variable alpha. Only the TTF carries it: Safari on iOS 27 fills the bounding box of every COLRv1 glyph
(WebKit bug 337117), so the web font leaves the color tables out and draws plain outlines.

Usage: python3 scripts/build.py   (from packages/font; needs fonttools[woff], see requirements.txt)
"""

import hashlib
import io
import json
import math
import sys
import unicodedata
from pathlib import Path

import fontTools
from fontTools import agl
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.designspaceLib import AxisDescriptor, DesignSpaceDocument, InstanceDescriptor, SourceDescriptor
from fontTools.fontBuilder import FontBuilder
from fontTools.misc.timeTools import timestampFromString
from fontTools.otlLib.builder import buildStatTable
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables import otTables as ot
from fontTools.ttLib.tables._g_l_y_f import Glyph, GlyphComponent, GlyphCoordinates
from fontTools.ttLib.tables.ttProgram import Program
from fontTools import subset, varLib
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "src" / "werewolf-dot.json"
OUT = ROOT / "fonts"
TTF_NAME = "WerewolfDot[GRID,ROND,wght].ttf"
WOFF2_NAME = "WerewolfDot.woff2"
# A fixed date keeps rebuilds byte-identical, so the sync test can compare hashes instead of fonts.
BUILD_DATE = "Sat Dec  5 00:00:00 2026"
DOT = "_dot"
# The logo mark keeps the logo's own dots: one dot per 2 by 2 block of the text grid.
BIG_DOT = "_dot2"
FOREGROUND = 0xFFFF
CIRCUMFLEX = "\u0302"


def parse_rows(rows, top=None):
    if not rows or any(len(r) != len(rows[0]) for r in rows):
        raise ValueError(f"rows must be a non-empty rectangle: {rows}")
    if top is None:
        top = len(rows) - 1
    dots = []
    for i, line in enumerate(rows):
        for col, ch in enumerate(line):
            if ch == "#":
                dots.append((col, top - i))
            elif ch != ".":
                raise ValueError(f"unexpected cell {ch!r} in {rows}")
    return {"dots": dots, "width": len(rows[0]), "top": top, "bottom": top - len(rows) + 1}


def glyph_name(ch, explicit=None):
    if explicit:
        return explicit
    cp = ord(ch)
    name = agl.UV2AGL.get(cp)
    return name if name else (f"uni{cp:04X}" if cp <= 0xFFFF else f"u{cp:05X}")


def load_source():
    data = json.loads(SOURCE.read_text(encoding="utf-8"))
    glyphs = {}
    for ch, entry in data["glyphs"].items():
        if isinstance(entry, list):
            entry = {"rows": entry}
        scale = entry.get("scale", 1)
        if scale > 1:
            top = entry.get("top", len(entry["rows"]) * scale - 1)
            g = parse_rows(entry["rows"], (top + 1) // scale - 1)
            g["big"], g["dots"] = g["dots"], []
            g["width"] *= scale
        else:
            g = parse_rows(entry["rows"], entry.get("top"))
        g["scale"] = scale
        g["char"] = ch
        g["name"] = glyph_name(ch, entry.get("name"))
        g["unicodes"] = [ord(ch)] + [ord(a) for a in entry.get("alias", [])]
        anchor = entry.get("anchor", {})
        g["anchorWidth"] = anchor.get("width", g["width"])
        g["anchorTop"] = anchor.get("top", max((r for _, r in g["dots"]), default=g["top"]))
        glyphs[ch] = g
    return data, glyphs


def mark_shape(mark, anchor_width, cell):
    if "rows" in mark:
        return parse_rows(mark["rows"], 0)
    # Marks were designed on a grid `cell` dots wide, so the variant follows the base's width in those cells.
    variant = "odd" if (anchor_width // cell) % 2 else "even"
    return parse_rows(mark[variant], 0)


def offset_x(anchor_width, mark_width, bias):
    exact = (anchor_width - mark_width) / 2
    if exact == int(exact):
        return int(exact)
    return math.ceil(exact) if bias == "right" else math.floor(exact)


def place(shape, dx, bottom_row):
    # Mark rows are parsed with their top line at row 0, so shift them to sit with their last line at bottom_row.
    lift = bottom_row - shape["bottom"]
    return [(c + dx, r + lift) for c, r in shape["dots"]], shape["top"] + lift


def compose_marks(base, marks, data):
    """Place a sequence of combining marks on a base glyph. Returns (dots, width)."""
    comp = data["composition"]
    gap_above, gap_below, gap_between = comp["gapAbove"], comp["gapBelow"], comp["gapBetweenMarks"]
    beside = comp["besideCircumflex"]
    cell = data["font"].get("cell", 1)
    aw, atop = base["anchorWidth"], base["anchorTop"]
    dots = list(base["dots"])
    above_bottom = atop + 1 + gap_above
    i = 0
    while i < len(marks):
        m = marks[i]
        spec = data["marks"][m]
        nxt = marks[i + 1] if i + 1 < len(marks) else None
        if m == CIRCUMFLEX and nxt in beside:
            side = beside[nxt]
            circ = mark_shape(data["marks"][CIRCUMFLEX], aw, cell)
            tone = mark_shape(data["marks"][nxt], aw, cell)
            group_width = circ["width"] + tone["width"]
            gx = offset_x(aw, group_width, "right" if side == "right" else "left")
            cx = gx if side == "right" else gx + tone["width"]
            tx = gx + circ["width"] if side == "right" else gx
            circ_dots, circ_top = place(circ, cx, above_bottom)
            tone_dots, tone_top = place(tone, tx, above_bottom + 1)
            dots += circ_dots + tone_dots
            above_bottom = max(circ_top, tone_top) + 1 + gap_between
            i += 2
            continue
        shape = mark_shape(spec, aw, cell)
        dx = offset_x(aw, shape["width"], spec.get("bias", "right"))
        if spec["place"] == "above":
            mdots, mtop = place(shape, dx, above_bottom)
            above_bottom = mtop + 1 + gap_between
        elif spec["place"] == "below":
            height = shape["top"] - shape["bottom"]
            mdots, _ = place(shape, dx, -1 - gap_below - height)
        elif spec["place"] == "horn":
            mdots, _ = place(shape, aw, atop)
        elif spec["place"] == "attachBelow":
            height = shape["top"] - shape["bottom"]
            mdots, _ = place(shape, dx, -1 - height)
        else:
            raise ValueError(f"unknown mark place {spec['place']}")
        dots += mdots
        i += 1
    dots = sorted(set(dots), key=lambda d: (-d[1], d[0]))
    min_col = min(c for c, _ in dots)
    shift = -min_col if min_col < 0 else 0
    dots = [(c + shift, r) for c, r in dots]
    width = max(base["width"] + shift, max(c for c, _ in dots) + 1)
    return dots, width


def resolve(ch, data, glyphs):
    """Split a character into the longest explicitly drawn base plus the marks left to place."""
    nfd = unicodedata.normalize("NFD", ch)
    for k in range(len(nfd), 0, -1):
        head = unicodedata.normalize("NFC", nfd[:k])
        if len(head) == 1 and head in glyphs:
            rest = list(nfd[k:])
            if any(m not in data["marks"] for m in rest):
                return None
            return head, rest
    return None


def build_glyph_set(data, glyphs):
    out = {}
    order = []

    def add(name, g):
        if name in out:
            raise ValueError(f"duplicate glyph name {name}")
        out[name] = g
        order.append(name)

    notdef = parse_rows(["#####", "#...#", "#...#", "#...#", "#...#", "#...#", "#####"])
    add(".notdef", {**notdef, "unicodes": [], "kind": "base"})

    wanted = "".join(data["coverage"].values())
    seen = set()
    for ch in list(glyphs.keys()) + list(wanted):
        if ch in seen:
            continue
        seen.add(ch)
        if ch in data["marks"]:
            continue
        if ch in glyphs:
            g = glyphs[ch]
            add(g["name"], {**g, "kind": "base"})
            continue
        if any(ord(ch) in g["unicodes"] for g in glyphs.values()):
            continue
        resolved = resolve(ch, data, glyphs)
        if resolved is None:
            raise ValueError(f"cannot draw {ch!r} (U+{ord(ch):04X}): no base glyph or unknown mark")
        head, rest = resolved
        base = glyphs[head]
        if rest and head in data["composition"]["softDotted"] and any(
            data["marks"][m]["place"] == "above" for m in rest
        ):
            base = glyphs[data["composition"]["softDotted"][head]]
        dots, width = compose_marks(base, rest, data)
        add(glyph_name(ch), {"dots": dots, "width": width, "unicodes": [ord(ch)], "char": ch, "kind": "base"})

    for name, alt in data["alternates"].items():
        g = parse_rows(alt["rows"], alt.get("top"))
        add(name, {**g, "unicodes": [], "kind": "base", "of": alt["of"], "feature": alt["feature"]})

    # A combining mark typed after a base we have no precomposed glyph for still shows, centered over a
    # lowercase-width glyph to its left.
    cell = data["font"].get("cell", 1)
    virtual = {"dots": [], "width": 6 * cell, "anchorWidth": 6 * cell, "anchorTop": data["font"]["xRows"] - 1}
    spacing = data["font"]["spacingColumns"]
    for m, spec in data["marks"].items():
        dots, _ = compose_marks(virtual, [m], data)
        mark_dots = [(c - virtual["width"] - spacing, r) for c, r in dots]
        add(spec["name"], {"dots": mark_dots, "width": 0, "unicodes": [ord(m)], "kind": "mark", "char": m})
    return out, order


def dot_glyph(radius, squareness, side_ratio):
    """One dot as 8 quadratic segments. Round: on-curve points on the circle, off-curve points on the tangents.
    Square: the same 16 points along the edges of a square, so the two masters interpolate."""
    half = radius * side_ratio
    points, flags = [], []
    for k in range(8):
        a_on = -k * math.pi / 4
        a_off = -(k * math.pi / 4 + math.pi / 8)
        circle_on = (radius * math.cos(a_on), radius * math.sin(a_on))
        circle_off = (radius / math.cos(math.pi / 8) * math.cos(a_off), radius / math.cos(math.pi / 8) * math.sin(a_off))
        square_on = square_point(a_on, half)
        square_off = square_point(a_off, half)
        for circ, sq, flag in ((circle_on, square_on, 1), (circle_off, square_off, 0)):
            x = circ[0] * (1 - squareness) + sq[0] * squareness
            y = circ[1] * (1 - squareness) + sq[1] * squareness
            points.append((round(x), round(y)))
            flags.append(flag)
    g = Glyph()
    g.numberOfContours = 1
    g.coordinates = GlyphCoordinates(points)
    g.flags = bytearray(flags)
    g.endPtsOfContours = [len(points) - 1]
    g.program = Program()
    g.program.fromBytecode(b"")
    return g


def square_point(angle, half):
    """Point on a square's edge at the given angle, measured the way the circle's points are: the eight
    on-curve angles land on corners and edge midpoints, the off-curve ones halfway along an edge."""
    c, s = math.cos(angle), math.sin(angle)
    scale = half / max(abs(c), abs(s))
    x, y = c * scale, s * scale
    # Off-curve angles (22.5 deg) would land at tan(22.5) of the edge; move them to its middle so each edge
    # is two straight halves.
    if not (math.isclose(abs(c), abs(s)) or math.isclose(c, 0, abs_tol=1e-9) or math.isclose(s, 0, abs_tol=1e-9)):
        if abs(c) > abs(s):
            y = math.copysign(half / 2, s)
            x = math.copysign(half, c)
        else:
            x = math.copysign(half / 2, c)
            y = math.copysign(half, s)
    return x, y


def composite(dots, pitch, big=(), scale=1):
    g = Glyph()
    if not dots and not big:
        g.numberOfContours = 0
        return g
    g.numberOfContours = -1
    g.components = []
    placed = [(DOT, col, row, 1) for col, row in dots] + [(BIG_DOT, col, row, scale) for col, row in big]
    for name, col, row, size in placed:
        comp = GlyphComponent()
        comp.glyphName = name
        comp.x = round((col + 0.5) * size * pitch)
        comp.y = round((row + 0.5) * size * pitch)
        comp.flags = 0x4
        g.components.append(comp)
    return g


def feature_code(data, glyphs, order, names_by_char):
    lines = ["languagesystem DFLT dflt;", "languagesystem latn dflt;", ""]
    ccmp = []
    for name in order:
        g = glyphs[name]
        ch = g.get("char")
        if g["kind"] != "base" or not ch or len(ch) != 1:
            continue
        nfd = unicodedata.normalize("NFD", ch)
        if len(nfd) < 2:
            continue
        sequences = set()
        for k in range(1, len(nfd)):
            head = unicodedata.normalize("NFC", nfd[:k])
            if len(head) == 1 and head in names_by_char:
                sequences.add((names_by_char[head],) + tuple(names_by_char[m] for m in nfd[k:]))
        for seq in sorted(sequences, key=lambda s: -len(s)):
            ccmp.append(f"  sub {' '.join(seq)} by {name};")
    lines += ["feature ccmp {", "  lookupflag 0;"] + ccmp + ["} ccmp;", ""]
    for feature in sorted({a["feature"] for a in data["alternates"].values()}):
        subs = [
            f"  sub {names_by_char[a['of']]} by {alt};"
            for alt, a in data["alternates"].items()
            if a["feature"] == feature
        ]
        lines += [f"feature {feature} {{"] + subs + [f"}} {feature};", ""]
    bases = [n for n in order if glyphs[n]["kind"] == "base" and n != ".notdef"]
    marks = [n for n in order if glyphs[n]["kind"] == "mark"]
    lines += [
        "table GDEF {",
        f"  GlyphClassDef [{' '.join(bases)}], , [{' '.join(marks)}], ;",
        "} GDEF;",
    ]
    return "\n".join(lines)


def build_master(data, glyphs, order, grids, wght, rond, grid):
    meta = data["font"]
    pitch = meta["pitch"]
    axes = meta["axes"]
    d = axes["wght"]["dotDiameter"]
    lo, hi = axes["wght"]["min"], axes["wght"]["max"]
    diameter = d[str(lo)] + (wght - lo) / (hi - lo) * (d[str(hi)] - d[str(lo)])
    squareness = 1 - (rond - axes["ROND"]["min"]) / (axes["ROND"]["max"] - axes["ROND"]["min"])
    alpha = axes["GRID"]["unlitAlpha"] * (grid - axes["GRID"]["min"]) / (axes["GRID"]["max"] - axes["GRID"]["min"])

    glyph_order = order + sorted(grids) + [DOT, BIG_DOT]
    fb = FontBuilder(meta["unitsPerEm"], isTTF=True)
    fb.font.recalcTimestamp = False
    fb.setupGlyphOrder(glyph_order)
    cmap = {}
    for name in order:
        for u in glyphs[name]["unicodes"]:
            cmap[u] = name
    fb.setupCharacterMap(cmap)

    table = {
        name: composite(glyphs[name]["dots"], pitch, glyphs[name].get("big", ()), glyphs[name].get("scale", 1))
        for name in order
    }
    for name, cols in grids.items():
        low, high = meta["gridRows"]
        table[name] = composite([(c, r) for c in range(cols) for r in range(low, high + 1)], pitch)
    table[DOT] = dot_glyph(diameter / 2, squareness, axes["ROND"]["squareSide"])
    table[BIG_DOT] = dot_glyph(diameter, squareness, axes["ROND"]["squareSide"])
    fb.setupGlyf(table)

    glyf = fb.font["glyf"]
    metrics = {}
    for name in glyph_order:
        g = glyf[name]
        g.recalcBounds(glyf)
        lsb = getattr(g, "xMin", 0) if g.numberOfContours else 0
        if name in glyphs:
            w = glyphs[name]["width"]
            advance = 0 if glyphs[name]["kind"] == "mark" else (w + meta["spacingColumns"]) * pitch
        else:
            advance = 0
        metrics[name] = (advance, lsb)
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=meta["ascender"], descent=meta["descender"])

    top_ink = max(
        (r for g in glyphs.values() for _, r in g["dots"]), default=meta["capRows"]
    )
    bottom_ink = min((r for g in glyphs.values() for _, r in g["dots"]), default=0)
    version = meta["version"]
    major, minor, *_ = (int(p) for p in version.split("."))
    fb.setupNameTable(
        {
            "copyright": "Copyright (c) 2026 Nguy\u1ec5n Duy Kh\u00e1nh",
            "familyName": meta["familyName"],
            "styleName": "Regular",
            "uniqueFontIdentifier": f"{meta['postScriptName']}-{version}",
            "fullName": meta["familyName"],
            "version": f"Version {major}.{minor:03d}",
            "psName": f"{meta['postScriptName']}-Regular",
            "licenseDescription": "Licensed under the MIT License. See the LICENSE file of the werewolf-ui repository.",
            "licenseInfoURL": "https://opensource.org/license/mit",
            "description": "The dot-matrix display face of the Werewolf design system.",
        },
        mac=False,
    )
    fb.setupOS2(
        version=4,
        sTypoAscender=meta["ascender"],
        sTypoDescender=meta["descender"],
        sTypoLineGap=0,
        usWinAscent=(top_ink + 1) * pitch,
        usWinDescent=-bottom_ink * pitch,
        sxHeight=meta["xRows"] * pitch,
        sCapHeight=meta["capRows"] * pitch,
        usWeightClass=400,
        achVendID="WWUI",
        fsSelection=0x40 | 0x80,
        fsType=0,
    )
    fb.setupPost()
    fb.setupHead(
        unitsPerEm=meta["unitsPerEm"],
        fontRevision=major + minor / 1000,
        created=timestampFromString(BUILD_DATE),
        modified=timestampFromString(BUILD_DATE),
    )

    color = {}
    for name in order:
        g = glyphs[name]
        if g["kind"] != "base" or name == ".notdef":
            continue
        layers = [
            {
                "Format": ot.PaintFormat.PaintGlyph,
                "Glyph": f"grid.{g['width'] + meta['spacingColumns']}",
                "Paint": {"Format": ot.PaintFormat.PaintSolid, "PaletteIndex": FOREGROUND, "Alpha": alpha},
            }
        ]
        if g["dots"] or g.get("big"):
            layers.append(
                {
                    "Format": ot.PaintFormat.PaintGlyph,
                    "Glyph": name,
                    "Paint": {"Format": ot.PaintFormat.PaintSolid, "PaletteIndex": FOREGROUND, "Alpha": 1.0},
                }
            )
        color[name] = {"Format": ot.PaintFormat.PaintColrLayers, "Layers": layers}
    fb.setupCOLR(color, version=1, allowLayerReuse=False)
    fb.setupCPAL([[(0.0, 0.0, 0.0, 1.0)]])
    return fb.font


def web_font(ttf):
    """The font without its color layer: no COLR or CPAL, no GRID axis, no grid glyphs. At GRID 0 the unlit dots are
    fully transparent, so the lit dots look the same as in the TTF."""
    font = instancer.instantiateVariableFont(TTFont(ttf, recalcTimestamp=False), {"GRID": 0})
    del font["COLR"], font["CPAL"]
    # The instancer drops glyphs that no longer vary from gvar, and the subsetter expects every glyph there: a round
    # trip fills them in.
    buffer = io.BytesIO()
    font.save(buffer)
    font = TTFont(buffer, recalcTimestamp=False)
    options = subset.Options(
        layout_features=["*"], name_IDs=["*"], name_languages=["*"], notdef_outline=True, glyph_names=False,
        recalc_timestamp=False,
    )
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=font.getBestCmap())
    subsetter.subset(font)
    font.flavor = "woff2"
    return font


def main():
    data, source_glyphs = load_source()
    glyphs, order = build_glyph_set(data, source_glyphs)
    spacing = data["font"]["spacingColumns"]
    grids = {
        f"grid.{g['width'] + spacing}": g["width"] + spacing
        for n, g in glyphs.items()
        if g["kind"] == "base" and n != ".notdef"
    }
    names_by_char = {}
    for name in order:
        g = glyphs[name]
        if g.get("char") and "of" not in g:
            names_by_char[g["char"]] = name
    fea = feature_code(data, glyphs, order, names_by_char)

    axes = data["font"]["axes"]
    a_w, a_r, a_g = axes["wght"], axes["ROND"], axes["GRID"]
    masters = []
    for w in (a_w["min"], a_w["default"], a_w["max"]):
        for r in (a_r["min"], a_r["max"]):
            masters.append((w, r, a_g["default"]))
    masters.append((a_w["default"], a_r["default"], a_g["max"]))

    ds = DesignSpaceDocument()
    for tag, spec in (("wght", a_w), ("ROND", a_r), ("GRID", a_g)):
        ax = AxisDescriptor()
        ax.tag, ax.name = tag, spec["name"]
        ax.minimum, ax.default, ax.maximum = spec["min"], spec["default"], spec["max"]
        ds.addAxis(ax)
    for w, r, g in masters:
        font = build_master(data, glyphs, order, grids, w, r, g)
        addOpenTypeFeaturesFromString(font, fea)
        src = SourceDescriptor()
        src.font = font
        src.name = f"master-wght{w}-rond{r}-grid{g}"
        src.location = {"Weight": w, "Roundness": r, "Grid": g}
        ds.addSource(src)

    weights = [(100, "Thin"), (200, "ExtraLight"), (300, "Light"), (400, "Regular"), (500, "Medium"),
               (600, "SemiBold"), (700, "Bold"), (800, "ExtraBold"), (900, "Black")]
    for value, style in weights:
        inst = InstanceDescriptor()
        inst.familyName = data["font"]["familyName"]
        inst.styleName = style
        inst.postScriptFontName = f"{data['font']['postScriptName']}-{style}"
        inst.location = {"Weight": value, "Roundness": a_r["default"], "Grid": a_g["default"]}
        ds.addInstance(inst)

    vf, _, _ = varLib.build(ds)
    buildStatTable(
        vf,
        [
            {"tag": "wght", "name": "Weight",
             "values": [{"value": v, "name": s, "flags": 0x2 if v == 400 else 0} for v, s in weights]},
            {"tag": "ROND", "name": "Roundness",
             "values": [{"value": 0, "name": "Square"}, {"value": 100, "name": "Round", "flags": 0x2}]},
            {"tag": "GRID", "name": "Grid",
             "values": [{"value": 0, "name": "Off", "flags": 0x2}, {"value": 100, "name": "On"}]},
        ],
    )
    vf.recalcTimestamp = False

    OUT.mkdir(exist_ok=True)
    ttf = OUT / TTF_NAME
    vf.flavor = None
    vf.save(ttf)
    woff = web_font(ttf)
    woff.save(OUT / WOFF2_NAME)

    info = {
        "source": hashlib.sha256(SOURCE.read_bytes()).hexdigest(),
        "builder": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
        "fonttools": fontTools.version,
        "glyphs": len(vf.getGlyphOrder()),
        "codepoints": len(vf.getBestCmap()),
        "webTables": sorted(t for t in TTFont(OUT / WOFF2_NAME).keys() if t != "GlyphOrder"),
        "files": {
            TTF_NAME: (OUT / TTF_NAME).stat().st_size,
            WOFF2_NAME: (OUT / WOFF2_NAME).stat().st_size,
        },
    }
    (OUT / "build-info.json").write_text(json.dumps(info, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(info, indent=2))


if __name__ == "__main__":
    sys.exit(main())
