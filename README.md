# Geology of Pakistan — Dr. Abdur Rauf Nizami

The website at **https://geologypakistan.com** preserves and presents the work of
Dr. Abdur Rauf Nizami, a retired professor of geology, researcher and writer: his
books (mostly in Urdu), articles, sketches and field photographs, all free to read online.

It is a plain static site (HTML, CSS and a little JavaScript, with no build step)
hosted on GitHub Pages.

## Files

| Path | What it is |
|---|---|
| `index.html` | The home page: intro, Books, Articles, Gallery, About & Contact |
| `book1.html` | The online reader for books and articles: `book1.html?pdf_type=<type>&file=<pdf name>` |
| `404.html` | Shown by GitHub Pages for any missing URL |
| `assets/styles.css` | All styles. Colours and fonts are set at the top in `:root` |
| `assets/script.js` | Mobile menu, scroll effects and the full-size image viewer |
| `assets/books/urdu/` | Book PDFs |
| `assets/articles/urdu/` | Article PDFs |
| `assets/images/` | Portrait (`hero1.jpg`) and book covers (`image_<book>.jpg`) |
| `sitemap.xml`, `robots.txt` | Help search engines find the site |
| `CNAME` | Custom domain for GitHub Pages |

## Adding a book

1. Put the PDF in `assets/books/urdu/` and the cover image in `assets/images/`.
2. In `book1.html`, add the PDF under `urdu_book` in the `CATALOG` list (the reader
   refuses files that aren't listed):
   ```js
   'book4_name.pdf': {"title": "English title", "urdu": "اردو عنوان"},
   ```
3. In `index.html`, copy one `<article class="book">` block inside `.book-grid` and
   change the cover, titles, description and link
   (`book1.html?pdf_type=urdu_book&file=book4_name.pdf`).

Books are read online only; the site has no download buttons by choice.

## Adding an article

1. Put the PDF in `assets/articles/urdu/`.
2. Add it under `urdu_article` in the `CATALOG` list in `book1.html`.
3. In `index.html`, find the right topic box in the Articles section and copy one
   `<li>` in its `.article-list`. Change the file name, the Urdu title and the
   English translation.

## Adding gallery images

The Gallery shows a "coming soon" note for now. `index.html` has a commented-out
example of the markup. Put images in `assets/gallery/`, along with a smaller
thumbnail of each (about 600 px wide), then replace the `.empty-state` box with
the example. Clicking a thumbnail opens the full image.

## After changing the CSS or JavaScript

The pages load `assets/styles.css?v=…` and `assets/script.js?v=…`. Browsers keep
these files for a while, so after editing either one, change the `v=` number to
today's date (for example `v=20270105`) in `index.html`, `book1.html` and
`404.html`. Visitors then get the new file straight away instead of a stale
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
