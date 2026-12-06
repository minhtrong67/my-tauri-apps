"""Regenerates the Windows icon assets from the SVG sources in this folder.

    pip install cairosvg pillow
    python design/gen_icons.py
    pnpm tauri icon design/app-icon.png      # PNG set, .icns and Square*Logo for every platform
    python design/gen_icons.py --ico-only    # re-apply the full-size .ico after `tauri icon`

Output
  design/app-icon.png                 1024 px master (input of `tauri icon`)
  src-tauri/icons/icon.ico            app / taskbar / Explorer icon (16-256 px, every Windows DPI step)
  src-tauri/icons/setup.ico           installer icon (app + green "install" badge)
  src-tauri/icons/uninstall.ico       Installed-apps icon (app + red "remove" badge)
  src-tauri/installer/*.bmp           NSIS wizard images (header 150x57, sidebar 164x314)
"""
import io, struct, sys, pathlib
import cairosvg
from PIL import Image, ImageDraw

here = pathlib.Path(__file__).parent
root = here.parent
icons = root / "src-tauri" / "icons"
installer = root / "src-tauri" / "installer"
icons.mkdir(parents=True, exist_ok=True); installer.mkdir(parents=True, exist_ok=True)
# Every size Windows asks for at 100-250 % display scaling.
ICO_SIZES = [16, 20, 24, 32, 40, 48, 64, 96, 128, 256]


def render(svg_name, size):
    png = cairosvg.svg2png(url=str(here / svg_name), output_width=size, output_height=size)
    return Image.open(io.BytesIO(png)).convert("RGBA")


def write_ico(path, svg_name):
    """Writes a multi-size .ico where every size is rendered from the SVG (crisp, no resampling blur)."""
    blobs = []
    for s in ICO_SIZES:
        buf = io.BytesIO(); render(svg_name, s).save(buf, "PNG", optimize=True); blobs.append((s, buf.getvalue()))
    head = struct.pack("<HHH", 0, 1, len(blobs))
    offset = 6 + 16 * len(blobs)
    entries, data = b"", b""
    for s, b in blobs:
        entries += struct.pack("<BBBBHHII", s % 256, s % 256, 0, 0, 1, 32, len(b), offset + len(data))
        data += b
    path.write_bytes(head + entries + data)


def gradient(w, h, top=(110, 168, 255), bottom=(11, 87, 208)):
    img = Image.new("RGB", (w, h)); px = img.load()
    for y in range(h):
        k = y / max(h - 1, 1)
        c = tuple(int(top[i] + (bottom[i] - top[i]) * k) for i in range(3))
        for x in range(w): px[x, y] = c
    return img


write_ico(icons / "icon.ico", "app-icon.svg")
write_ico(icons / "setup.ico", "setup-icon.svg")
write_ico(icons / "uninstall.ico", "uninstall-icon.svg")
if "--ico-only" not in sys.argv:
    render("app-icon.svg", 1024).save(here / "app-icon.png")
    # NSIS wizard images must be BMP
    hdr = gradient(150, 57)
    logo = render("app-icon.svg", 48); hdr.paste(logo, (98, 4), logo); hdr.save(installer / "header.bmp")
    side = gradient(164, 314)
    big = render("app-icon.svg", 128); side.paste(big, (18, 44), big)
    ImageDraw.Draw(side).rounded_rectangle((18, 250, 146, 254), 2, fill=(255, 255, 255)); side.save(installer / "sidebar.bmp")
print("icons ok")
