"""Turns the museum workbook and photos into the files museum.html reads.

    python tools/build_museum.py "C:/path/to/museum"

The folder holds samples.xlsx and photos/ (S001-1.jpg, S001-2.jpg, S001-scale.jpg ...).
Writes assets/museum/samples.json and web-sized photos in assets/museum/img/.
Originals are never changed. Needs: pip install openpyxl pillow
"""
import datetime, json, re, sys
from pathlib import Path
from openpyxl import load_workbook
from PIL import Image, ImageOps

sys.stdout.reconfigure(encoding='utf-8')
if len(sys.argv) < 2:
    sys.exit(__doc__)
SRC = Path(sys.argv[1])
OUT = Path(__file__).resolve().parent.parent / 'assets' / 'museum'
IMG = OUT / 'img'
PHOTO = re.compile(r'^(S\d{3})-(\d+|scale)\.(jpe?g|png|webp)$', re.I)
TYPES = ('Rock', 'Mineral', 'Fossil')
problems, notes = [], []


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
        'tour': text(r.get('In the tour?')).lower() == 'yes',
        'placeholder': text(r.get('Private notes')).upper() == 'PLACEHOLDER',
        'photos': []})
for sid in photos.keys() - seen:
    problems.append(f'Photos for {sid} have no row in the workbook.')

IMG.mkdir(parents=True, exist_ok=True)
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
        s['photos'].append({'file': base, 'w': size[0], 'h': size[1], 'scale': k == 'scale'})
for f in IMG.glob('S[0-9][0-9][0-9]-*.webp'):       # photos of samples since removed
    if f.name not in keep: f.unlink()

samples.sort(key=lambda s: (-s['ma'], s['id']))       # oldest first
used = {s['area'] for s in samples}
data = {'areas': [a for a in areas.values() if a['en'] in used], 'ages': ages, 'samples': samples}
(OUT / 'samples.json').write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding='utf-8')
print(f'{len(samples)} samples, {len(keep)} images, {sum(f.stat().st_size for f in IMG.glob("*.webp")) / 1e6:.1f} MB')
for title, items in (('TO FIX', problems), ('For information', notes)):
    if items: print(f'\n{title}:\n' + '\n'.join('  - ' + i for i in items))
