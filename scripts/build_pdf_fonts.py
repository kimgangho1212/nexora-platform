"""Makes the static, subset fonts used by the PDF documents (assets/fonts).

Usage: python3 scripts/build_pdf_fonts.py <NotoSansKR.ttf> <NotoSansSC.ttf>
Sources: the variable fonts from https://github.com/google/fonts (SIL Open Font License 1.1).
Needs: pip install fonttools
"""
import sys
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

LATIN = set(range(0x20, 0x7F)) | set(range(0xA0, 0x100)) | {0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2022, 0x2026, 0x20A9, 0x2190, 0x2192, 0x2605, 0x25CF, 0x25A0, 0x2713}
CJK_PUNCT = set(range(0x3000, 0x3020)) | set(range(0xFF01, 0xFF5F))
HANGUL = set(range(0xAC00, 0xD7A4)) | set(range(0x3131, 0x3164))
GB2312 = {ord(bytes([a, b]).decode("gb2312")) for a in range(0xB0, 0xF8) for b in range(0xA1, 0xFF) if not (a == 0xD7 and b > 0xF9)}

for src, name, chars in ((sys.argv[1], "NotoSansKR", HANGUL), (sys.argv[2], "NotoSansSC", GB2312)):
    for weight, label in ((400, "Regular"), (700, "Bold")):
        font = instancer.instantiateVariableFont(TTFont(src), {"wght": weight})
        opts = subset.Options(layout_features=["kern", "ccmp"], hinting=False, notdef_outline=True, name_IDs=["*"])
        s = subset.Subsetter(opts)
        s.populate(unicodes=LATIN | CJK_PUNCT | chars)
        s.subset(font)
        font.save(f"assets/fonts/{name}-{label}.ttf")
