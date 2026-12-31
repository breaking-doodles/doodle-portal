"""
字檔瘦身：只留頁面用得到的字，讓入口網站載入更快。

什麼時候要跑：改了 links.js、index.html 或 portal*.js 裡的中文字之後。
（`npm test` 會檢查有沒有字不在字檔裡，沒過就跑這個。）

用法（在專案根目錄）：
    python -m pip install fonttools brotli
    python tools/subset-fonts.py

原始字檔取自同一層的塗鴉牆專案 public-doodle-bouncy-entrance/public/fonts/。
產出：fonts/*.woff2、styles/fonts.css、fonts/charset.txt（測試用的字表）。
"""
from pathlib import Path
import sys

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent

# 掃這些檔案裡出現的字
TEXT_FILES = ["index.html", "404.html", "links.js", *[p.name for p in ROOT.glob("portal*.js")], *[p.name for p in ROOT.glob("gate*.js")]]

# 一定要有的字：英數、常用標點，和之後新增網址時常會用到的字
BASE_CHARS = (
    "".join(chr(c) for c in range(0x20, 0x7F))
    + "•"  # 密碼框的遮罩圓點（U+2022），少了它登入頁的圓點會和另外兩站不一樣
    + "　、。，：；！？「」『』（）【】〈〉・…—～★☆＋－／"
    + "正式站測試站連線中連得到連不上檢查已複製開新分頁關閉搜尋常用釘選取消全部"
    + "網址說明作品串接各組後台管理大螢幕"
)

# (字型名稱, 粗細, 主要原始檔, rare/ 裡補字分檔的前綴)
# 少用的字（例如全形標點）在 rare/ 的分檔裡，工具會自動去找並另外輸出。
FACES = [
    ("Sarasa Mono TC", 700, ["sarasa-mono-tc-bold.woff2"], "sarasa-mono-tc-700"),
    ("GenSekiGothic TW", 400, ["genseki-tw-400-latin.woff2", "genseki-tw-400-cjk.woff2"], "genseki-tw-400"),
    ("GenSekiGothic TW", 700, ["genseki-tw-700-latin.woff2", "genseki-tw-700-cjk.woff2"], "genseki-tw-700"),
]


# 可以用第一個參數指定原始字檔資料夾。沒指定才往上找。
def find_source_dir() -> Path:
    if len(sys.argv) > 1:
        return Path(sys.argv[1])
    # 往上找同一層的塗鴉牆專案（worktree 也找得到）
    for parent in ROOT.parents:
        candidate = parent / "public-doodle-bouncy-entrance" / "public" / "fonts"
        if candidate.is_dir():
            return candidate
    sys.exit("找不到塗鴉牆的字檔資料夾，請把路徑當參數傳進來。")


def to_ranges(codepoints):
    """把一串字碼整理成 unicode-range 寫法。"""
    out, cps = [], sorted(codepoints)
    i = 0
    while i < len(cps):
        j = i
        while j + 1 < len(cps) and cps[j + 1] == cps[j] + 1:
            j += 1
        out.append(f"U+{cps[i]:X}" if i == j else f"U+{cps[i]:X}-{cps[j]:X}")
        i = j + 1
    return ", ".join(out)


# 會先刪掉輸出目錄裡所有的 woff2 字檔，再重建字檔、樣式和測試用字表。
def main():
    src = find_source_dir()
    text = BASE_CHARS + "".join(
        (ROOT / f).read_text(encoding="utf-8") for f in TEXT_FILES if (ROOT / f).exists()
    )
    # 略過換行和縮排用的定位字元，但保留半形與全形空格。
    wanted = {ord(c) for c in text if not c.isspace() or c in " 　"}

    out_dir = ROOT / "fonts"
    out_dir.mkdir(exist_ok=True)
    for old in out_dir.glob("*.woff2"):
        old.unlink()  # 清掉舊的輸出，避免留下沒用到的檔案

    css, covered, total = ["/* 由 tools/subset-fonts.py 產生，請勿手改 */"], set(), 0
    for family, weight, main_files, rare_prefix in FACES:
        sources = [(src / f, f) for f in main_files]
        sources += [
            (f, f"{rare_prefix}-r{f.stem.rsplit('-', 1)[1]}.woff2")
            for f in sorted((src / "rare").glob(f"{rare_prefix}-*.woff2"))
        ]
        # 同一字型和粗細先用主檔，再從分檔補缺字。換粗細時要重新計算。
        face_done = set()
        for src_path, out_name in sources:
            font = TTFont(src_path)
            keep = (wanted & set(font.getBestCmap())) - face_done
            if not keep:
                continue
            face_done |= keep
            opts = subset.Options()
            opts.flavor = "woff2"
            opts.layout_features = ["*"]
            opts.name_IDs = ["*"]
            sub = subset.Subsetter(opts)
            sub.populate(unicodes=keep)
            sub.subset(font)
            out = out_dir / out_name
            font.save(out)
            size = out.stat().st_size
            total += size
            css.append(
                "@font-face {\n"
                f"  font-family: '{family}';\n  font-style: normal;\n  font-weight: {weight};\n"
                "  font-display: swap;\n"
                f"  src: url('../fonts/{out_name}') format('woff2');\n"
                f"  unicode-range: {to_ranges(keep)};\n}}"
            )
            print(f"{out_name:32} {len(keep):5} 字  {size/1024:7.1f} KB")
        # 字表合併所有字型的結果。字表裡有的字，不一定每種粗細都有。
        covered |= face_done

    (ROOT / "styles" / "fonts.css").write_text("\n".join(css) + "\n", encoding="utf-8")
    cjk = sorted(c for c in covered if c > 0x2E7F)
    (ROOT / "fonts" / "charset.txt").write_text("".join(map(chr, cjk)) + "\n", encoding="utf-8")
    print(f"合計 {total/1024:.1f} KB，中文 {len(cjk)} 字")


if __name__ == "__main__":
    main()
