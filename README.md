# Geology of Pakistan — Dr. Abdur Rauf Nizami

The website at **https://geologypakistan.com** preserves and presents the work of
Dr. Abdur Rauf Nizami, geology teacher, researcher and writer: his books
(mostly in Urdu), research papers, articles and lectures, all free to read online.

It is a plain static site (HTML, CSS and a little JavaScript, with no build step)
hosted on GitHub Pages.

## Files

| Path | What it is |
|---|---|
| `index.html` | The home page: intro, Books, Research, Articles, Museum, About & Contact |
| `book1.html` | The online reader for books and articles: `book1.html?pdf_type=<type>&file=<pdf name>`. Opens only files that `index.html` links to |
| `404.html` | Shown by GitHub Pages for any missing URL |
| `assets/styles.css` | All styles. Colours and fonts are set at the top in `:root` |
| `assets/script.js` | Mobile menu, scroll effects and the full-size image viewer |
| `assets/fieldmap.js` | The field-areas map in the Research section, with its list of places |
| `assets/books/urdu/` | Book PDFs |
| `assets/articles/urdu/` | Article PDFs |
| `assets/images/` | Portrait (`hero1.jpg`) and book covers (`image_<book>.jpg`) |
| `museum.html`, `assets/museum*` | The virtual museum, its styles, script, map and samples |
| `assets/museum-door.js` | The moving museum entrance on the home page |
| `tools/build_museum.py` | Turns the museum workbook and photos into website files |
| `tools/museum/` | Setup for a new computer, the blank form, placeholders and helper scripts |
| `sitemap.xml`, `robots.txt` | Help search engines find the site |
| `CNAME` | Custom domain for GitHub Pages |

## Adding a book

1. Put the PDF in `assets/books/urdu/` and the cover image in `assets/images/`.
2. In `index.html`, copy one `<article class="book">` block inside `.book-grid` and
   change the cover, titles, description and link
   (`book1.html?pdf_type=urdu_book&file=book4_name.pdf`).
3. Add its reader address to `sitemap.xml` (copy a line and change the file name),
   so Google can find it.

Titles are written only in `index.html`. The reader (`book1.html`) opens a file
only if `index.html` links to it, and reads the titles from that link's card.

Books are read online only; the site has no download buttons by choice.

## Adding an article

1. Put the PDF in `assets/articles/urdu/`.
2. In `index.html`, find the right topic box in the Articles section and copy one
   `<li>` in its `.article-list`. Change the file name, the Urdu title and the
   English translation. The reader and the map pick up the titles from there.
3. Add its reader address to `sitemap.xml` (copy a line and change the file name),
   so Google can find it.
4. If it is about a particular place, add it to that place in `PLACES` in
   `assets/fieldmap.js`, like the Urdu articles already there.

## Adding a research paper

Research papers are linked to where they're published (mostly the University of
the Punjab's website), not stored here, to save space.

1. In `index.html`, in the Research section, copy one `<li class="paper">` under
   *Journal papers* (or *Conference papers & abstracts*). Keep the list newest
   first, and give it a unique `id`, such as `salt-range-2011`. The newest 6 (or 5)
   are always shown. Older ones sit inside the `<details class="more-papers">`
   block below them, so if the new paper pushes one past that limit, move the
   oldest visible item into it and update its "Show N older" label.
2. Add the paper to the `"@graph"` list in the `application/ld+json` block at
   the top of `index.html`. This helps search engines.
3. If it is about a particular place, put it on the map: in `PLACES` in
   `assets/fieldmap.js`, add a line linking to `#<id>` under that place, or copy an
   entry for a new place (name, latitude, longitude). The pin colours itself. Links to items in a collapsed list open that list automatically.
4. If the total changes, update the counts: the number badge next to the list
   heading and the "Research papers" figure in the intro.

Newspaper, magazine and other writing that isn't online goes in the
*Other writing* list at the end of the Articles section.

## Adding a video

The *Video lectures* block, under the field-areas map in `index.html`, lists
videos from the YouTube channel (https://www.youtube.com/@geologyofpakistan8600).
To add one, copy a `<li>` in `.video-list` and change `data-video` to the video's
ID (the part after `watch?v=` in its link), along with the title. Nothing is
loaded from YouTube until a visitor presses play.

## The virtual museum

`museum.html` shows whatever is in `assets/museum/samples.json`. Never edit that
file by hand: it is made from an Excel workbook and a folder of photos, both kept
outside this repository.

1. In `samples.xlsx`, fill one row per sample (S001, S002 ...). The first sheet
   explains how. Set "Show on website?" to Yes.
2. Put the photos in the `photos` folder next to it: `S001-1.jpg` (main),
   `S001-2.jpg`, `S001-3.jpg` (more views) and `S001-scale.jpg` (with a ruler).
3. Run `python tools/build_museum.py "path/to/museum folder"`. It lists anything
   missing or misspelt, removes the background of each main photo, and makes the
   web-sized images. Everything happens offline and the originals stay as they are;
   the notes at the top of the script say what it needs.
4. Look at `cutouts/_check.png` (before and after). The script explains how to
   correct a cut-out or use the plain photo instead.

On a new computer, first run `python tools/museum/setup.py`. It makes the folder with
the form and the photos folder, and downloads what step 3 needs. The same folder of
scripts holds the blank form, the placeholder samples, and the scripts that made the
form, the map and the placeholder drawings.

The map and the collection show the cut-outs; "Look closer" shows the real photo.

Each sample then appears by itself under its area on the map and its age on the
timeline. New areas are added on the workbook's *Areas* sheet. The columns "Exact
place" and "Private notes" are never published.

The museum shows a "Prototype" note while any sample has PLACEHOLDER in "Private
notes". Before launch, also remove the `noindex` line in `museum.html` and add the
page to `sitemap.xml`.

## After changing the CSS or JavaScript

The pages load `assets/styles.css?v=…` and `assets/script.js?v=…`. Browsers keep
these files for a while, so after editing either one, change the `v=` number to
today's date (for example `v=20270105`) in `index.html`, `book1.html` and
`404.html`. `index.html` has it on three lines. Visitors then get the new file straight away instead of a stale
copy that scrambles the layout.

## Preview locally

```sh
python -m http.server 8000
```

Then open http://localhost:8000. The book reader needs a server, so opening the
file directly from disk won't work.

## Deploying

Push to the branch GitHub Pages publishes from (Settings → Pages). The `CNAME` file
keeps the custom domain.
