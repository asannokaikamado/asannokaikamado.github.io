"""img/今月の献立.JPG と img/kondate_old/ の写真から、index.html の献立表（重なった紙）を作り直します。

使い方（リポジトリのフォルダで実行）:
    python tools/update_kondate.py

一番手前が img/今月の献立.JPG、後ろが img/kondate_old/今月の献立(YYYYMM).JPG の新しい順です。
index.html の <!-- kondate:start --> と <!-- kondate:end --> の間だけを書き換えます。
"""
import re
import sys
import unicodedata

from update_gallery import INDEX, ROOT, jpeg_size

CURRENT = ROOT / "img" / "今月の献立.JPG"
OLD_DIR = ROOT / "img" / "kondate_old"
START, END = "<!-- kondate:start -->", "<!-- kondate:end -->"
PAST_COUNT = 2  # 後ろに重ねる過去の献立表の枚数
OLD_PATTERN = re.compile(r"^今月の献立\((\d{4})(\d{2})\)\.jpe?g$", re.IGNORECASE)


def past_menus():
    found = []
    for path in OLD_DIR.iterdir():
        m = OLD_PATTERN.match(unicodedata.normalize("NFC", path.name))
        if m:
            found.append((int(m.group(1)), int(m.group(2)), path))
    return sorted(found, reverse=True)[:PAST_COUNT]


def card(pos, path, label, title, alt, current=False):
    width, height = jpeg_size(path)
    src = path.relative_to(ROOT).as_posix()
    mark = " data-kondate" if current else ""
    return [
        f'          <a class="kondate" style="--pos: {pos}" href="{src}" target="_blank" rel="noopener" data-title="{title}"{mark}>',
        f'            <span class="kondate-label">{label}</span>',
        f'            <img src="{src}" alt="{alt}" width="{width}" height="{height}" loading="lazy" decoding="async"{mark}>',
        "          </a>",
    ]


def main():
    # Windows のコンソールでも日本語のメッセージを表示できるようにする
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    text = INDEX.read_text(encoding="utf-8")
    if START not in text or END not in text:
        sys.exit(f"index.html に {START} と {END} が見つかりません")

    past = past_menus()
    lines = [f'        <div class="menu-stack" id="kondateStack" style="--behind: {len(past)}">']
    lines += card(0, CURRENT, "最新の献立", "最新", "今月の献立表。日替わり弁当A・Bの毎日のおかず", current=True)
    for pos, (year, month, path) in enumerate(past, 1):
        title = f"{year}年{month}月"
        lines += card(pos, path, f"{month}月の献立", title, f"{title}の献立表。日替わり弁当A・Bの毎日のおかず")
    lines.append("        </div>")

    head, rest = text.split(START, 1)
    _, tail = rest.split(END, 1)
    INDEX.write_text(head + START + "\n" + "\n".join(lines) + "\n        " + END + tail, encoding="utf-8", newline="\n")
    print("献立表を更新しました（最新" + "".join(f"、{y}年{m}月" for y, m, _ in past) + "）")


if __name__ == "__main__":
    main()
