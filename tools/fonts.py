"""
Cuts the page's fonts out of the full ones: only the letters of French and English, only the
styles the page uses. Both families are under the SIL Open Font License 1.1.

  npm pack @fontsource-variable/google-sans-flex @fontsource/b612   (then unpack both in a folder)
  python3 -m venv venv && venv/bin/pip install fonttools brotli
  venv/bin/python tools/fonts.py <folder that holds google-sans-flex/ and b612/>
"""
import sys
from pathlib import Path

from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

SOURCE = Path(sys.argv[1])
OUT = Path(__file__).parent.parent / "src" / "assets" / "fonts"
LETTERS = [
    *range(0x20, 0x7F), *range(0xA0, 0x100), 0x152, 0x153, 0x178,
    0x2009, 0x202F, 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026,
    0x2190, 0x2192, 0x2212, 0x00D7,
]


def write(source: Path, name: str, axes: dict | None = None) -> None:
    font = TTFont(source)
    options = Options()
    options.flavor = "woff2"
    options.layout_features = ["kern", "liga", "calt", "ccmp", "locl", "mark", "tnum", "lnum", "zero"]
    options.hinting = False
    subsetter = Subsetter(options)
    subsetter.populate(unicodes=LETTERS)
    subsetter.subset(font)
    if axes:
        font = instantiateVariableFont(font, axes)
    font.flavor = "woff2"
    font.save(OUT / name)
    print(name, round((OUT / name).stat().st_size / 1024), "KB")


OUT.mkdir(parents=True, exist_ok=True)
flex = SOURCE / "google-sans-flex/files/google-sans-flex-latin-full-normal.woff2"
write(flex, "display.woff2", {"ROND": 100, "slnt": 0, "opsz": 96, "wdth": 114, "wght": 760})
write(flex, "text.woff2", {"ROND": 100, "slnt": 0, "opsz": 18, "wdth": 100, "wght": (400, 700)})
write(SOURCE / "b612/files/b612-latin-400-normal.woff2", "data.woff2")
write(SOURCE / "b612/files/b612-latin-700-normal.woff2", "data-bold.woff2")
