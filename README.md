# Cowabunga Tattoo — cowabunga-tattoo.com

Static site hosted on **Netlify** (deploys from this repository). Netlify ignores Apache `.htaccess`;
redirect rules live in [`_redirects`](_redirects), response headers in [`_headers`](_headers).

## Languages and pages

Every language has its own address, so search engines index each one:

| Page   | Ukrainian (default) | Russian     | English     |
| ------ | ------------------- | ----------- | ----------- |
| Home   | `/`                 | `/ru/`      | `/en/`      |
| Prices | `/price`            | `/ru/price` | `/en/price` |

These pages are **generated**: do not edit `index.html`, `price.html`, `ru/` or `en/` by hand.

- Markup: `templates/index.html`, `templates/price.html`
- Texts: `translations/uk.json`, `translations/ru.json`, `translations/en.json`

After changing a template or a translation, rebuild and commit the result:

```sh
python3 tools/build_i18n.py
```

The script (Python 3, no dependencies) also regenerates `sitemap.xml`.
See the comment at the top of `tools/build_i18n.py` for the template syntax.

## Portfolio photos

The grid on the home page shows 600px copies from `images/inst/thumbs/`; the lightbox opens the
originals from `images/inst/`. When adding a photo, also make its thumbnail:

```sh
cwebp -q 74 -resize 600 0 -metadata none images/inst/39.webp -o images/inst/thumbs/39.webp
```

and add a `workAlt39` description to each translation file.

## Paintings gallery

`/paintings/` is a prebuilt React app (its source is not in this repository). The `_redirects`
rule serves its shell for every `/paintings/...` address.
