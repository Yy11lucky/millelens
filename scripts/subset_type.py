"""Build a local, variable Simplified Chinese subset from the supported text.

The web build uses the checked-in WOFF2. This optional tool takes a local
Google Fonts NotoSansSC[wght].ttf file as its only external argument.
"""

import re
import sys
from hashlib import sha256
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

SOURCE_DIGEST = "a3041811a78c361b1de50f953c805e0244951c21c5bd412f7232ef0d899af0da"
ROOT = Path(__file__).resolve().parents[1]
source = Path(sys.argv[1])
if sha256(source.read_bytes()).hexdigest() != SOURCE_DIGEST:
    raise ValueError("Expected the Noto Sans SC 2.004 variable font distributed by Google Fonts")

characters = set("、，。？！《》“”‘’（）【】；：／％＜＞＝＋－・")
for path in (ROOT / "src").rglob("*"):
    if path.suffix in {".tsx", ".ts", ".css"}:
        characters.update(re.findall("[\u3400-\u9fff]", path.read_text(encoding="utf-8")))

font = TTFont(source, recalcTimestamp=False)
options = subset.Options()
options.flavor = "woff2"
options.hinting = False
options.name_IDs = ["*"]
options.layout_features = ["ccmp"]
worker = subset.Subsetter(options=options)
worker.populate(text="".join(sorted(characters)))
worker.subset(font)
# Give the derived subset its own family name. Keep the original notices.
for name in font["name"].names:
    new_value = {
        1: "MilleLens Han",
        2: "Regular",
        3: "MilleLensHan-2.004",
        4: "MilleLens Han",
        6: "MilleLensHan",
        16: "MilleLens Han",
        17: "Regular",
        25: "MilleLensHan",
    }.get(name.nameID)
    if new_value:
        name.string = new_value.encode(name.getEncoding())
target = ROOT / "src/fonts/millelens-han.woff2"
target.parent.mkdir(exist_ok=True)
font.flavor = "woff2"
font.save(target)
print(len(font.getBestCmap()), "code points,", target.stat().st_size, "bytes")
