"""Builds the static TrueType files React Native needs, from this package's variable WOFF2 files.

React Native reads neither WOFF2 nor `unicode-range`, and Android cannot pick a weight inside a
custom family. So each weight becomes a file and a family of its own, and the Arabic glyphs of
Vazirmatn are merged into the Latin of Cal Sans, which on the web the browser does per character.
The merged files are named Erbium Sans and stay under the SIL Open Font License of both sources.

    python packages/fonts/scripts/build-native.py   (needs fonttools and brotli)
"""

import tempfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

from fontTools.merge import Merger, Options
from fontTools.ttLib import TTFont
from fontTools.ttLib.scaleUpem import scale_upem
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "native"
WEIGHTS = {"Regular": 400, "Medium": 500, "SemiBold": 600, "Bold": 700}
UNITS = 2000

CAL = "Copyright 2021 The Cal Sans Project Authors (https://github.com/calcom/font)"
VAZIRMATN = "Copyright 2015 The Vazirmatn Project Authors (https://github.com/rastikerdar/vazirmatn)"
PAPER = "Copyright 2025 The Paper-Mono.Git Project Authors (https://github.com/paper-design/paper-mono.git)"


def instance(source, weight):
    """One weight of a variable font, at its default on every other axis."""
    font = TTFont(ROOT / source, recalcTimestamp=False)
    location = {
        axis.axisTag: weight if axis.axisTag == "wght" else axis.defaultValue
        for axis in font["fvar"].axes
    }
    font = instantiateVariableFont(font, location, inplace=True)
    font.flavor = None

    if font["head"].unitsPerEm != UNITS:
        scale_upem(font, UNITS)

    # Rebuilt by the merger, or of no use to a phone's text engine.
    for table in ("STAT", "DSIG", "meta", "gasp", "MVAR", "HVAR", "avar"):
        if table in font:
            del font[table]

    return font


def rename(font, family, style, weight, copyright_notice):
    """Gives a file one family name, one style and one PostScript name: `Family-Style`."""
    names = font["name"]
    names.names = []
    postscript = f"{family.replace(' ', '')}-{style}"

    for name_id, value in {
        0: copyright_notice,
        1: postscript,
        2: "Regular",
        3: postscript,
        4: postscript,
        6: postscript,
        13: "Licensed under the SIL Open Font License, Version 1.1.",
        14: "https://openfontlicense.org",
        16: family,
        17: style,
    }.items():
        names.setName(value, name_id, 3, 1, 0x409)
        names.setName(value, name_id, 1, 0, 0)

    font["OS/2"].usWeightClass = weight
    # The style is in the family name, so no engine should embolden or slant the glyphs again.
    font["OS/2"].fsSelection = (font["OS/2"].fsSelection & ~0b100001) | 0b1000000
    font["head"].macStyle = 0

    return postscript


def merge(latin, arabic):
    """The Latin font with every character it lacks taken from the Arabic one."""
    with tempfile.TemporaryDirectory() as directory:
        paths = []

        for index, font in enumerate((latin, arabic)):
            path = Path(directory) / f"{index}.ttf"
            font.save(path)
            paths.append(str(path))

        return Merger(options=Options(drop_tables=["vhea", "vmtx"])).merge(paths)


def build_sans(style):
    weight = WEIGHTS[style]
    latin = instance("CalSansVF.woff2", weight)
    created, modified = latin["head"].created, latin["head"].modified
    metrics = latin["hhea"].ascent, latin["hhea"].descent, latin["hhea"].lineGap
    font = merge(latin, instance("Vazirmatn-Arabic-VF.woff2", weight))

    # Lines keep the Latin rhythm. Arabic marks may reach past it, so clipping allows for both.
    hhea, os2, head = font["hhea"], font["OS/2"], font["head"]
    hhea.ascent, hhea.descent, hhea.lineGap = metrics
    os2.sTypoAscender, os2.sTypoDescender, os2.sTypoLineGap = metrics
    os2.usWinAscent = max(metrics[0], head.yMax)
    os2.usWinDescent = max(-metrics[1], -head.yMin)
    # The sources' own dates, so a rebuild gives the same bytes.
    font.recalcTimestamp = False
    head.created, head.modified = created, modified

    name = rename(font, "Erbium Sans", style, weight, f"{CAL}. {VAZIRMATN}")
    font.save(OUTPUT / f"{name}.ttf")

    return name, len(font.getBestCmap())


def build_mono(style):
    font = instance("PaperMonoVF.woff2", WEIGHTS[style])
    name = rename(font, "Paper Mono", style, WEIGHTS[style], PAPER)
    font.save(OUTPUT / f"{name}.ttf")

    return name, len(font.getBestCmap())


def main():
    OUTPUT.mkdir(exist_ok=True)

    with ProcessPoolExecutor(max_workers=4) as pool:
        jobs = [pool.submit(build_sans, style) for style in WEIGHTS]
        jobs += [pool.submit(build_mono, style) for style in ("Regular", "Medium")]

        for job in jobs:
            print(*job.result(), "characters")


if __name__ == "__main__":
    main()
