"""Turns the museum workbook and photos into the files museum.html reads.

    python tools/build_museum.py "C:/path/to/museum"

The folder holds samples.xlsx and photos/ (S001-1.jpg, S001-2.jpg, S001-scale.jpg ...).
Writes assets/museum/samples.json and web-sized photos in assets/museum/img/.
Everything happens on this computer; originals are never changed.

The main photo also gets a cut-out with its background removed. Cut-outs are kept in
cutouts/ next to photos/, with _check.png showing them all. To correct one, replace
its PNG there; to show the plain photo instead, write its number (S001) on a line of
cutouts/keep-original.txt.

Needs openpyxl, pillow and onnxruntime, and the model file isnet-general-use.onnx in
../museum-tools/ (from github.com/danielgatis/rembg/releases, tag v0.0.0).
"""
import datetime, json, re, sys
from pathlib import Path
from openpyxl import load_workbook
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps

sys.stdout.reconfigure(encoding='utf-8')
if len(sys.argv) < 2:
    sys.exit(__doc__)
SRC = Path(sys.argv[1])
OUT = Path(__file__).resolve().parent.parent / 'assets' / 'museum'
IMG = OUT / 'img'
PHOTO = re.compile(r'^(S\d{3})-(\d+|scale)\.(jpe?g|png|webp)$', re.I)
TYPES = ('Rock', 'Mineral', 'Fossil')
problems, notes = [], []
CUTS = SRC / 'cutouts'
MODEL = SRC.parent / 'museum-tools' / 'isnet-general-use.onnx'
session = None


def cut_out(im, sid):
    """The photo with its background made transparent, trimmed to the sample."""
    global session
    import numpy as np
    import onnxruntime as ort
    session = session or ort.InferenceSession(str(MODEL), providers=['CPUExecutionProvider'])
    a = np.asarray(im.resize((1024, 1024), Image.LANCZOS)).astype('float32')
    a = (a / max(a.max(), 1) - .5).transpose(2, 0, 1)[None]
    m = session.run(None, {session.get_inputs()[0].name: a})[0][0, 0]
    m = np.clip(((m - m.min()) / max(m.max() - m.min(), 1e-6) - .35) / .4, 0, 1)
    mask = Image.fromarray((m * 255).astype('uint8'))
    # Gaps the outside can't reach are part of the stone, so fill them
    solid = ImageOps.expand(mask.point(lambda v: 255 if v > 110 else 0), 1, 0)
    ImageDraw.floodfill(solid, (0, 0), 128)
    holes = solid.crop((1, 1, 1025, 1025)).point(lambda v: 255 if v == 0 else 0)
    filled = np.asarray(holes).mean() / 255
    area, edge = (m > .5).mean(), max((m[0] > .5).mean(), (m[-1] > .5).mean(), (m[:, 0] > .5).mean(), (m[:, -1] > .5).mean())
    if filled > .01: notes.append(f'{sid}: gaps in the cut-out were filled in. Look at it in _check.png.')
    if area < .04: problems.append(f'{sid}: hardly anything was found in the photo. Retake it closer, or add {sid} to keep-original.txt.')
    if edge > .06: problems.append(f'{sid}: the sample touches the edge of the photo. Retake it with space all round.')
    mask = ImageChops.lighter(mask, holes.filter(ImageFilter.MaxFilter(5))).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8))
    out = im.convert('RGBA'); out.putalpha(mask.resize(im.size, Image.LANCZOS))
    return out.crop(mask.resize(im.size).point(lambda v: 255 if v > 20 else 0).getbbox() or (0, 0) + im.size)


def on_square(cut, side):
    """Cut-out centred on a transparent square with a soft shadow."""
    c = cut.copy(); c.thumbnail((round(side * .88), round(side * .88)), Image.LANCZOS)
    if max(c.size) < side * .88:
        k = side * .88 / max(c.size); c = c.resize((round(c.width * k), round(c.height * k)), Image.LANCZOS)
    x, y = (side - c.width) // 2, (side - c.height) // 2
    base = Image.new('RGBA', (side, side)); base.paste((0, 0, 0, 190), (x + side // 60, y + side // 32), c.split()[3])
    base = base.filter(ImageFilter.GaussianBlur(side / 40)); base.alpha_composite(c, (x, y))
    return base


def rows(sheet):
    """Rows as dicts keyed by the header text up to any '('."""
    it = sheet.iter_rows(values_only=True)
    head = [str(h or '').split('(p')[0].strip() for h in next(it)]
    for r in it:
        yield {h: (c.strip() if isinstance(c, str) else c) for h, c in zip(head, r) if h}


def text(v):
    if v is None:
        return ''
    if isinstance(v, (datetime.datetime, datetime.date)):
        return f'{v.day} {v:%B %Y}'
    return str(int(v)) if isinstance(v, float) and v.is_integer() else str(v).strip()


wb = load_workbook(SRC / 'samples.xlsx', data_only=True)
areas = {text(r['Area']): {'en': text(r['Area']), 'ur': text(r['Area (Urdu)']), 'lat': r['Latitude'], 'lng': r['Longitude']}
         for r in rows(wb['Areas']) if r.get('Area')}
ages = [{'en': text(r['Age']), 'ur': text(r['Age (Urdu)']), 'from': r['From million years'], 'to': r['To million years']}
        for r in rows(wb['Ages']) if r.get('Age')]
age_by = {a['en']: a for a in ages}

photos = {}
for f in sorted((SRC / 'photos').iterdir()):
    m = PHOTO.match(f.name)
    if m:
        photos.setdefault(m[1].upper(), {})[m[2].lower()] = f
    elif f.is_file() and f.name.lower() not in ('thumbs.db', 'desktop.ini'):
        problems.append(f'Photo "{f.name}": name not understood. Use S001-1.jpg, S001-2.jpg or S001-scale.jpg.')

samples, seen = [], set()
for r in rows(wb['Samples']):
    sid = text(r.get('Sample no.')).upper()
    if not sid or sid == 'S000':            # S000 is the worked example
        continue
    if not any(text(v) for k, v in r.items() if k != 'Sample no.'):   # a number with nothing filled in yet
        continue
    if not re.fullmatch(r'S\d{3}', sid):
        problems.append(f'"{sid}": sample numbers look like S001.'); continue
    if sid in seen:
        problems.append(f'{sid}: this number is used twice.'); continue
    seen.add(sid)
    if text(r.get('Show on website?')).lower() != 'yes':
        notes.append(f'{sid}: not shown ("Show on website?" is not Yes).'); continue
    area, age, kind = text(r.get('Area')), text(r.get('Geological age')), text(r.get('Type')).capitalize()
    wrong = []
    if not text(r.get('Name (English)')): wrong.append('English name is empty')
    if kind not in TYPES: wrong.append(f'type "{kind}" should be Rock, Mineral or Fossil')
    if area not in areas: wrong.append(f'area "{area}" is not in the Areas sheet')
    if age not in age_by: wrong.append(f'age "{age}" is not in the Ages sheet')
    if '1' not in photos.get(sid, {}): wrong.append(f'photo {sid}-1.jpg is missing')
    ma = r.get('Million years') if isinstance(r.get('Million years'), (int, float)) else None
    if age in age_by:
        lo, hi = age_by[age]['to'], age_by[age]['from']
        if ma is not None and not lo <= ma <= hi: wrong.append(f'{ma} million years is outside the {age} ({hi} to {lo})')
        if ma is None: ma = round((lo + hi) / 2, 1)
    if wrong:
        problems.append(f'{sid}: ' + '; '.join(wrong) + '. Left out.'); continue
    for col in ('Name (Urdu)', 'Description (English)', 'Description (Urdu)'):
        if not text(r.get(col)): notes.append(f'{sid}: {col} is empty.')
    # "Exact place" and "Private notes" are deliberately not published.
    samples.append({
        'id': sid, 'type': kind, 'area': area, 'age': age, 'ma': ma,
        'name': {'en': text(r['Name (English)']), 'ur': text(r.get('Name (Urdu)'))},
        'formation': text(r.get('Rock formation')), 'collected': text(r.get('When collected')),
        'size': text(r.get('Size')), 'paper': text(r.get('Related paper')),
        'text': {'en': text(r.get('Description (English)')), 'ur': text(r.get('Description (Urdu)'))},
        'story': {'en': text(r.get('His story (English)')), 'ur': text(r.get('His story (Urdu)'))},
        'star': text(r.get('Star piece?')).lower() == 'yes',
        'placeholder': text(r.get('Private notes')).upper() == 'PLACEHOLDER',
        'photos': []})
for sid in photos.keys() - seen:
    problems.append(f'Photos for {sid} have no row in the workbook.')

if not samples:
    sys.exit('No sample is ready yet, so the website files were left as they are.\n' + '\n'.join('  - ' + i for i in problems + notes))

IMG.mkdir(parents=True, exist_ok=True)
CUTS.mkdir(exist_ok=True)
plain = CUTS / 'keep-original.txt'
plain = set(plain.read_text(encoding='utf-8').upper().split()) if plain.exists() else set()
sheet = []
keep = set()
for s in samples:
    order = sorted(photos[s['id']], key=lambda k: 10**6 if k == 'scale' else int(k))
    for k in order:
        im = ImageOps.exif_transpose(Image.open(photos[s['id']][k])).convert('RGB')   # also drops GPS data
        base = f"{s['id']}-{k}"
        for suffix, side, q in (('', 1600, 82), ('-small', 480, 78)):
            if suffix and k != order[0] and len(order) < 2: continue
            c = im.copy(); c.thumbnail((side, side), Image.LANCZOS)
            c.save(IMG / f'{base}{suffix}.webp', quality=q, method=5); keep.add(f'{base}{suffix}.webp')
            if not suffix: size = c.size
        if k == order[0]:
            s['cut'] = s['id'] not in plain
            if s['cut']:
                png, src = CUTS / f'{base}.png', photos[s['id']][k]
                if not png.exists() or png.stat().st_mtime < src.stat().st_mtime:
                    big = im.copy(); big.thumbnail((1600, 1600), Image.LANCZOS); cut_out(big, s['id']).save(png)
                cut = Image.open(png).convert('RGBA')
                for suffix, side, q in (('-cut', 1000, 84), ('-cut-small', 420, 80)):
                    on_square(cut, side).save(IMG / f'{base}{suffix}.webp', quality=q, method=5); keep.add(f'{base}{suffix}.webp')
                sheet.append((s['id'], im.copy(), cut))
        s['photos'].append({'file': base, 'w': size[0], 'h': size[1], 'scale': k == 'scale'})
for f in IMG.glob('S[0-9][0-9][0-9]-*.webp'):       # photos of samples since removed
    if f.name not in keep: f.unlink()

if sheet:                                            # before and after, side by side
    page = Image.new('RGB', (1500, 310 * -(-len(sheet) // 3)), (60, 60, 60)); d = ImageDraw.Draw(page)
    for n, (sid, im, cut) in enumerate(sheet):
        x, y = n % 3 * 500, n // 3 * 310
        im.thumbnail((240, 280)); page.paste(im, (x, y + 20)); c = on_square(cut, 250); page.paste((38, 32, 25), (x + 245, y + 20, x + 495, y + 300)); page.paste(c, (x + 245, y + 35), c); d.text((x + 4, y + 4), sid, fill='white')
    page.save(CUTS / '_check.png')

samples.sort(key=lambda s: (-s['ma'], s['id']))       # oldest first
used = {s['area'] for s in samples}
data = {'areas': [a for a in areas.values() if a['en'] in used], 'ages': ages, 'samples': samples}
(OUT / 'samples.json').write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding='utf-8')
print(f'{len(samples)} samples, {len(keep)} images, {sum(f.stat().st_size for f in IMG.glob("*.webp")) / 1e6:.1f} MB')
for title, items in (('TO FIX', problems), ('For information', notes)):
    if items: print(f'\n{title}:\n' + '\n'.join('  - ' + i for i in items))
