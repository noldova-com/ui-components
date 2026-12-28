# @license
# Copyright (c) Noldova.
#
# This source code is licensed under the license found in the
# LICENSE file in the root directory of this source tree.
"""Makes the kit's icon font from the font of Material Symbols and the table in sizes.json. See README.md."""
import copy
import hashlib
import json
import re
import sys
from pathlib import Path

from fontTools import subset
from fontTools.otlLib.builder import buildLookup, buildSingleSubstSubtable
from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

FOLDER = Path(__file__).resolve().parent
ROOT = FOLDER.parents[3]
SOURCE = ROOT / "node_modules/material-symbols/material-symbols-rounded.woff2"
TARGET = ROOT / "assets/fonts/material-symbols-rounded.woff2"
# The files the font is made from and the font itself, each with its SHA-256, which the Icon font check compares.
RECORD = FOLDER / "record.json"
# The documentation site, which serves only the icons its pages draw.
SITE = ROOT / "src/noldova.ui.components.angular.docs"
SITE_FONTS = SITE / "public/assets/fonts"
SITE_NOTICE = SITE / "public/assets/licenses/README.txt"
SITE_STYLES = SITE / "src/styles.css"
WEIGHT = 300
BOX = 24
# Its height is the thickness of a line.
LINE = "remove"
# The font shows a second drawing under this ending when an icon is filled.
FILLED = ".fill"
# What a name the font doesn't have shows in place of its letters.
UNKNOWN = "indeterminate_question_box"


class Points(BasePen):
    """The points of a drawing, with some along each curve."""

    def __init__(self, glyphs):
        super().__init__(glyphs)
        self.points = []

    def _moveTo(self, point):
        self.points.append(point)

    _lineTo = _moveTo

    def _curveToOne(self, first, second, end):
        start = self.points[-1]
        for step in range(1, 9):
            t = step / 8
            u = 1 - t
            self.points.append(tuple(u**3 * start[k] + 3 * u * u * t * first[k] + 3 * u * t * t * second[k] + t**3 * end[k] for k in (0, 1)))


def names_of(font):
    """The icon names with their glyphs, from the font's ligatures."""
    letters = {glyph: chr(code) for code, glyph in sorted(font.getBestCmap().items(), reverse=True) if code < 128}
    names = {}
    for lookup in font["GSUB"].table.LookupList.Lookup:
        for table in lookup.SubTable:
            table = getattr(table, "ExtSubTable", table)
            if table.LookupType == 4:
                for first, ligatures in table.ligatures.items():
                    for ligature in ligatures:
                        names["".join(letters.get(t, "?") for t in [first, *ligature.Component]).lower()] = ligature.LigGlyph
    return names


def points_of(font, glyph):
    glyphs = font.getGlyphSet()
    pen = Points(glyphs)
    glyphs[glyph].draw(pen)
    unit = BOX / font["head"].unitsPerEm
    return [(x * unit, y * unit) for x, y in pen.points]


def sides(points):
    xs, ys = [t[0] for t in points], [t[1] for t in points]
    return max(xs) - min(xs), max(ys) - min(ys)


def covered(points):
    """The area of the convex hull."""
    def half(ordered):
        kept = []
        for x, y in ordered:
            while len(kept) > 1 and (kept[-1][0] - kept[-2][0]) * (y - kept[-2][1]) <= (kept[-1][1] - kept[-2][1]) * (x - kept[-2][0]):
                kept.pop()
            kept.append((x, y))
        return kept[:-1]
    ordered = sorted(set(points))
    hull = half(ordered) + half(ordered[::-1])
    return abs(sum(hull[i - 1][0] * hull[i][1] - hull[i][0] * hull[i - 1][1] for i in range(len(hull)))) / 2


def size_of(points):
    return (max(sides(points)) + covered(points) ** 0.5) / 2


class Weights:
    """Some drawings of the font at single weights, each weight made once."""

    def __init__(self, source, glyphs):
        self.font = TTFont(source)
        options = subset.Options(layout_features=[], glyph_names=True, notdef_outline=True)
        cut = subset.Subsetter(options)
        cut.populate(glyphs=glyphs)
        cut.subset(self.font)
        self.made = {}

    def at(self, weight):
        if weight not in self.made:
            self.made[weight] = instancer.instantiateVariableFont(copy.deepcopy(self.font), {"opsz": BOX, "GRAD": 0, "wght": weight})
        return self.made[weight]


def solve(weights, names, name, percent):
    """The weight and the factor that give the wanted size with lines as thick as before."""
    usual = weights.at(WEIGHT)
    line, side = sides(points_of(usual, names[LINE]))[1], max(sides(points_of(usual, names[name])))

    def miss(weight):
        font = weights.at(weight)
        factor = side * percent / 100 / max(sides(points_of(font, names[name])))
        return abs(sides(points_of(font, names[LINE]))[1] * factor - line), weight, factor
    return min(miss(t) for t in range(100, 701, 25))[1:]


def move(coordinates, factor, middle):
    return [(round((x - middle[0]) * factor + middle[0]), round((y - middle[1]) * factor + middle[1])) for x, y in coordinates]


def resize(font, result, glyph, factor, middle):
    """Puts a drawing of one weight into the result, larger or smaller around the middle of its box."""
    drawing = copy.deepcopy(font["glyf"][glyph])
    if drawing.isComposite():
        raise ValueError(f"{glyph} is made of other drawings.")
    # What changes on the way to the filled form grows with the drawing.
    changes = copy.deepcopy(font["gvar"].variations.get(glyph, []))
    for change in changes:
        change.coordinates = [t if t is None else (round(t[0] * factor), round(t[1] * factor)) for t in change.coordinates]
    drawing.coordinates = type(drawing.coordinates)(move(drawing.coordinates, factor, middle))
    drawing.recalcBounds(font["glyf"])
    result["glyf"][glyph] = drawing
    result["gvar"].variations[glyph] = changes
    result["hmtx"][glyph] = (result["hmtx"][glyph][0], drawing.xMin)


def draw_unknown(font, glyph):
    """Turns each letter no name took into one icon, after the names, so a name the font doesn't have shows as an icon, cut to its box."""
    letters = {name: glyph for code, name in font.getBestCmap().items() if chr(code).isascii() and (chr(code).isalnum() or chr(code) == "_")}
    table = font["GSUB"].table
    lookups = table.LookupList
    lookups.Lookup.append(buildLookup([buildSingleSubstSubtable(letters)]))
    lookups.LookupCount = len(lookups.Lookup)
    names = {index for index, t in enumerate(lookups.Lookup) if any(getattr(s, "ExtSubTable", s).LookupType == 4 for s in t.SubTable)}
    features = [t.Feature for t in table.FeatureList.FeatureRecord]
    variations = getattr(table, "FeatureVariations", None)
    for record in variations.FeatureVariationRecord if variations else []:
        features += [t.Feature for t in record.FeatureTableSubstitution.SubstitutionRecord]
    features = [t for t in features if names.intersection(t.LookupListIndex)]
    if not features:
        raise ValueError("The font has no ligatures.")
    # Two features can share one table.
    for feature in {id(t): t for t in features}.values():
        feature.LookupListIndex.append(lookups.LookupCount - 1)
        feature.LookupCount = len(feature.LookupListIndex)


def cut_for_site():
    """Puts the kit's drawings in the site's font: the icons the site's notice names, never filled."""
    font = instancer.instantiateVariableFont(TTFont(TARGET, recalcTimestamp=False), {"FILL": 0})
    names = names_of(font)
    notice = SITE_NOTICE.read_text(encoding="utf-8")
    wanted = re.search(r"icon_names=([a-z0-9_,]+)", notice).group(1).split(",")
    missing = [t for t in wanted if t not in names]
    if missing:
        raise ValueError(f"The kit's font lacks {', '.join(missing)}.")
    kept = {names[t] for t in wanted}
    # The letters stay, so every icon they still spell would stay too.
    for lookup in font["GSUB"].table.LookupList.Lookup:
        for table in lookup.SubTable:
            table = getattr(table, "ExtSubTable", table)
            if table.LookupType == 4:
                left = {first: [t for t in ligatures if t.LigGlyph in kept] for first, ligatures in table.ligatures.items()}
                table.ligatures = {first: ligatures for first, ligatures in left.items() if ligatures}
    options = subset.Options(layout_features=["*"], flavor="woff2", recalc_timestamp=False)
    cut = subset.Subsetter(options)
    cut.populate(unicodes=[t for t in font.getBestCmap() if t < 128])
    cut.subset(font)
    made = SITE_FONTS / "material-symbols.woff2"
    font.flavor = "woff2"
    font.save(made)
    usual = r"material-symbols-[0-9a-f]{8}\.woff2"
    for old in SITE_FONTS.iterdir():
        if re.fullmatch(usual, old.name):
            old.unlink()
    result = made.rename(SITE_FONTS / f"material-symbols-{digest(made)[:8]}.woff2")
    notice = re.sub(r"(?m)^SHA-256: [0-9a-f]{64}", f"SHA-256: {digest(result)}", notice)
    SITE_NOTICE.write_bytes(re.sub(usual, result.name, notice).encode())
    SITE_STYLES.write_bytes(re.sub(usual, result.name, SITE_STYLES.read_text(encoding="utf-8")).encode())
    print(f"The site's font holds {len(wanted)} icons in {result.stat().st_size} bytes.")
    return result


def digest(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


def build():
    # The time of the build stays out, so the same inputs give the same file.
    result = instancer.instantiateVariableFont(TTFont(SOURCE, recalcTimestamp=False), {"opsz": BOX, "GRAD": 0, "wght": WEIGHT})
    names = names_of(result)
    sizes = json.loads((FOLDER / "sizes.json").read_text())
    drawn = set(result.getGlyphOrder())
    glyphs = {t: [g for g in (names[t], names[t] + FILLED) if g in drawn] for t in [*sizes, LINE]}
    weights = Weights(SOURCE, [g for t in glyphs.values() for g in t])
    em, hhea = result["head"].unitsPerEm, result["hhea"]
    middle = (em / 2, (hhea.ascent + hhea.descent) / 2)
    for name, percent in sizes.items():
        glyph = names[name]
        weight, factor = solve(weights, names, name, percent)
        font = weights.at(weight)
        before = size_of(points_of(result, glyph))
        for each in glyphs[name]:
            resize(font, result, each, factor, middle)
        after = points_of(result, glyph)
        print(f"{name:14} {percent:4}%  size {before:4.1f} -> {size_of(after):4.1f}  weight {weight}")
    draw_unknown(result, names[UNKNOWN])
    result.flavor = "woff2"
    result.save(TARGET)
    files = [SOURCE, FOLDER / "build.py", FOLDER / "sizes.json", TARGET, cut_for_site()]
    record = {t.relative_to(ROOT).as_posix(): digest(t) for t in files}
    RECORD.write_bytes((json.dumps(record, indent=2) + "\n").encode())


def show(file):
    font = instancer.instantiateVariableFont(TTFont(SOURCE), {"opsz": BOX, "GRAD": 0, "wght": WEIGHT})
    names = names_of(font)
    for name in sorted(Path(file).read_text().split(), key=lambda t: -size_of(points_of(font, names[t]))):
        points = points_of(font, names[name])
        print(f"{name:28} {size_of(points):4.1f}  {sides(points)[0]:4.1f} x {sides(points)[1]:4.1f}")


if __name__ == "__main__":
    if sys.argv[1:2] == ["--list"]:
        show(sys.argv[2])
    else:
        build()
