# Working on geologypakistan.com

Static site, no build step. `README.md` explains every file; read it first.

## Branches
- `main` is the live site (GitHub Pages). Everything on it is public within minutes.
- `museum` is the unfinished virtual museum, with placeholder samples. Merge it into
  `main` only when the owner asks for the launch.

## Working rules
- Commit locally, test in a browser at desktop and phone width, then ask before every
  push to `main`. One approval covers one push. Afterwards check the live site.
- Raise `?v=` in the HTML files whenever CSS or JavaScript changes.
- Dr. Abdur Rauf Nizami is described as a "teacher". Do not write "professor" or "retired".
- Books and articles are read online only: no download buttons.
- Link to papers hosted elsewhere instead of adding PDFs here; keep a local copy outside
  the repository.
- Titles are written once, in `index.html`.
- Maps show Kashmir, including Aksai Chin, as part of Pakistan (`assets/museum/map.json`).
- Keep changes small. Explain things in plain words; the owner is not a programmer.

## Museum
- The map is explored by clicking, never by scrolling. Scrolling leads to the collection.
- Cut-outs are shown on the map and in the collection; "Look closer" shows the real photo.
- The filled form and original photos stay outside this public repository. The form has
  private columns ("Exact place", "Private notes") that must never be published.
- New computer: `python tools/museum/setup.py`, then see "The virtual museum" in README.md.

## Before the museum goes live
1. Build from the real folder, look at `cutouts/_check.png`, and check names and ages with him.
2. He approves the title "The stones he brought home" (a suggestion so far) and the map outline.
3. Remove `noindex` from `museum.html`, add it to `sitemap.xml`, raise `?v=`, merge, ask, push.

## Waiting for
His first samples and photos; his CV; whether *Geotectonics* is 1991 or 2019; the
"Quran and Geology" book; scans of the 1987, 1992 and 2012 papers.
