"""Contact sheet of prototype previews: one row per folder, with its PNG views side by side.

    python3 tools/prototype_sheet.py <saida.jpg> <pasta> [<pasta> ...]

Each folder is one asset's preview output (tools/prototype_preview.cjs). The row is labeled with the folder name.
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


def font(size, bold=False):
    name = 'DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf'
    try:
        return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/' + name, size)
    except OSError:
        return ImageFont.load_default()


def main(out, folders):
    W, H, PAD, LABEL = 270, 480, 10, 40
    rows = []
    for folder in folders:
        pngs = sorted(Path(folder).glob('*.png'))[:4]
        if not pngs:
            print('sem imagens:', folder)
            continue
        row = Image.new('RGB', (PAD + len(pngs) * (W + PAD), LABEL + H + PAD), (18, 22, 24))
        draw = ImageDraw.Draw(row)
        draw.text((PAD, 8), Path(folder).name, font=font(22, True), fill=(227, 192, 126))
        for i, png in enumerate(pngs):
            im = Image.open(png).convert('RGB')
            im.thumbnail((W, H))
            row.paste(im, (PAD + i * (W + PAD), LABEL))
            draw.text((PAD + i * (W + PAD) + 6, LABEL + 4), png.stem.split('-')[-1], font=font(16), fill=(255, 255, 255))
        rows.append(row)
    if not rows:
        sys.exit('nenhuma pasta com imagens')
    sheet = Image.new('RGB', (max(r.width for r in rows), sum(r.height for r in rows)), (18, 22, 24))
    y = 0
    for r in rows:
        sheet.paste(r, (0, y))
        y += r.height
    sheet.save(out, quality=88)
    print(out, sheet.size)


if __name__ == '__main__':
    if len(sys.argv) < 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2:])
