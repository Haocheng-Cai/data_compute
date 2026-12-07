"""生成 PWA 图标（一次性脚本，需要 Pillow：pip install pillow）。

    python tools/make_icons.py

图标内容：品牌色底 + 白色日历 + 对勾，含义即「日期核对」。
"""

from pathlib import Path

from PIL import Image, ImageDraw

BRAND = (15, 118, 110, 255)  # #0F766E
BRAND_DEEP = (11, 92, 86, 255)
WHITE = (255, 255, 255, 255)

SCALE = 4  # 超采样倍数，用于抗锯齿
OUT_DIR = Path(__file__).resolve().parent.parent / "assets" / "icons"


def draw_icon(size: int, *, maskable: bool = False, full_bleed: bool = False) -> Image.Image:
    s = size * SCALE
    img = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    if maskable or full_bleed:
        d.rectangle([0, 0, s, s], fill=BRAND)
        content = 0.78  # 内容收进 maskable 安全区
    else:
        d.rounded_rectangle([0, 0, s, s], radius=int(s * 0.22), fill=BRAND)
        content = 1.0

    cx = cy = s / 2
    hw = s * 0.29 * content  # 日历半宽

    body = [cx - hw, cy - 0.86 * hw, cx + hw, cy + 0.96 * hw]
    radius = int(0.18 * hw)
    d.rounded_rectangle(body, radius=radius, fill=WHITE)

    # 顶部色带：圆角矩形 + 下方补一个直角矩形，把下缘压平
    header_bottom = cy - 0.34 * hw
    d.rounded_rectangle([body[0], body[1], body[2], header_bottom], radius=radius, fill=BRAND_DEEP)
    d.rectangle([body[0], cy - 0.56 * hw, body[2], header_bottom], fill=BRAND_DEEP)

    # 两个挂环
    ring_w = 0.13 * hw
    for offset in (-0.45, 0.45):
        x = cx + offset * hw
        d.rounded_rectangle(
            [x - ring_w / 2, cy - 1.04 * hw, x + ring_w / 2, cy - 0.66 * hw],
            radius=int(ring_w / 2),
            fill=WHITE,
        )

    # 对勾
    points = [
        (cx - 0.44 * hw, cy + 0.30 * hw),
        (cx - 0.12 * hw, cy + 0.60 * hw),
        (cx + 0.48 * hw, cy - 0.02 * hw),
    ]
    d.line(points, fill=BRAND, width=int(0.17 * hw), joint="curve")
    for x, y in points:
        r = 0.085 * hw
        d.ellipse([x - r, y - r, x + r, y + r], fill=BRAND)

    return img.resize((size, size), Image.LANCZOS)


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    draw_icon(192).save(OUT_DIR / "icon-192.png")
    draw_icon(512).save(OUT_DIR / "icon-512.png")
    draw_icon(512, maskable=True).save(OUT_DIR / "icon-maskable-512.png")
    # iOS 会自己裁圆角，图标不能带透明边
    draw_icon(180, full_bleed=True).save(OUT_DIR / "apple-touch-icon.png")

    for path in sorted(OUT_DIR.glob("*.png")):
        print(path.name, path.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
