#!/usr/bin/env python3
"""Build the static multilingual pages of cowabunga-tattoo.com.

Every language gets its own URL so search engines can index each one:

    /            /price            Ukrainian (default, x-default)
    /ru/         /ru/price         Russian
    /en/         /en/price         English

Sources (edit these):
    templates/index.html, templates/price.html   markup with translation keys
    translations/uk.json, ru.json, en.json        all texts

Generated (do not edit by hand, they are overwritten):
    index.html, price.html, ru/*.html, en/*.html, sitemap.xml

Run from the project root after changing a template or a translation:
    python3 tools/build_i18n.py

Template syntax
    data-i18n="key"          element text is replaced with the translation
                             (\\n becomes <br> for class "i18n-pre" and faqText* keys)
    data-i18n-aria="key"     sets aria-label   (also -alt → alt, -title → title)
    {{t:key}}                translation, HTML-escaped (titles, meta, attributes)
    {{json:key}}             translation, JSON-escaped (inside JSON-LD)
    {{page:/}} {{page:/price}}  link to that page in the current language
    {{lang}} {{map_lang}} {{canonical}} {{hreflang}} {{og_locale}}
    {{og_locale_alternates}} {{lang_switch}} {{lang_switch_menu}} {{generated_note}}

Python 3 standard library only.
"""
import datetime
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = 'https://cowabunga-tattoo.com'
LANGS = ['uk', 'ru', 'en']
DEFAULT_LANG = 'uk'
PAGES = {'index': '/', 'price': '/price'}  # template name -> path in the default language
OG_LOCALE = {'uk': 'uk_UA', 'ru': 'ru_UA', 'en': 'en_US'}
SWITCH_LABEL = {'uk': 'UA', 'ru': 'RU', 'en': 'EN'}

ELEMENT_RE = re.compile(
    r'<(?P<tag>[a-zA-Z][\w-]*)(?P<attrs>[^>]*?\sdata-i18n="(?P<key>[^"]+)"[^>]*)>(?P<body>.*?)</(?P=tag)>',
    re.S,
)
ATTR_KINDS = {'aria': 'aria-label', 'alt': 'alt', 'title': 'title'}
TAG_WITH_ATTR_KEY_RE = re.compile(r'<[a-zA-Z][^>]*\sdata-i18n-(?:aria|alt|title)="[^"]+"[^>]*>')
PLACEHOLDER_RE = re.compile(r'\{\{([a-z_]+)(?::([^}]+))?\}\}')

warnings = []


def page_path(path, lang):
    """URL path of a page in a language: '/price' + 'ru' -> '/ru/price'."""
    prefix = '' if lang == DEFAULT_LANG else '/' + lang
    return prefix + '/' if path == '/' else prefix + path


def output_file(name, lang):
    folder = ROOT if lang == DEFAULT_LANG else ROOT / lang
    return folder / f'{name}.html'


def one_line(text):
    return ' '.join(str(text).split())


def element_text(value, keep_breaks):
    if keep_breaks:
        return '<br>'.join(html.escape(line.strip(), quote=False) for line in str(value).strip().split('\n'))
    return html.escape(one_line(value), quote=False)


def translate_elements(doc, dict_, lang, name):
    def replace(match):
        tag, attrs, key, body = match.group('tag', 'attrs', 'key', 'body')
        if re.search(r'<(?!br\s*/?>)', body):
            sys.exit(f'{name}: data-i18n="{key}" wraps other elements; put the key on the innermost element')
        clean_attrs = re.sub(r'\sdata-i18n="[^"]*"', '', attrs)
        if key not in dict_:
            warnings.append(f'{lang}/{name}: missing key "{key}" (template text kept)')
            return f'<{tag}{clean_attrs}>{body}</{tag}>'
        keep_breaks = 'i18n-pre' in attrs or key.startswith('faqText')
        return f'<{tag}{clean_attrs}>{element_text(dict_[key], keep_breaks)}</{tag}>'

    return ELEMENT_RE.sub(replace, doc)


def translate_attributes(doc, dict_, lang, name):
    def replace(match):
        tag = match.group(0)
        for kind, attr in ATTR_KINDS.items():
            found = re.search(rf'\sdata-i18n-{kind}="([^"]+)"', tag)
            if not found:
                continue
            key = found.group(1)
            tag = tag.replace(found.group(0), '')
            if key not in dict_:
                warnings.append(f'{lang}/{name}: missing key "{key}" ({attr} kept)')
                continue
            value = html.escape(one_line(dict_[key]), quote=True)
            if re.search(rf'\s{attr}="[^"]*"', tag):
                tag = re.sub(rf'(\s{attr}=")[^"]*(")', lambda m: m.group(1) + value + m.group(2), tag, count=1)
            else:
                tag = re.sub(r'(\s*/?>)$', f' {attr}="{value}"' + r'\1', tag, count=1)
        return tag

    return TAG_WITH_ATTR_KEY_RE.sub(replace, doc)


def lang_switch(path, lang, dict_, extra_class=''):
    label = html.escape(one_line(dict_.get('langLabel', 'Language')), quote=True)
    cls = 'lang-switch' + (' ' + extra_class if extra_class else '')
    links = []
    for other in LANGS:
        current = ' aria-current="true"' if other == lang else ''
        links.append(
            f'<a class="lang-switch__btn" href="{page_path(path, other)}" hreflang="{other}" lang="{other}"{current}>'
            f'{SWITCH_LABEL[other]}</a>'
        )
    return f'<nav class="{cls}" aria-label="{label}">' + ''.join(links) + '</nav>'


def fill_placeholders(doc, dict_, lang, name, path):
    canonical = SITE + page_path(path, lang)
    hreflang = '\n'.join(
        [f'  <link rel="alternate" hreflang="{other}" href="{SITE + page_path(path, other)}">' for other in LANGS]
        + [f'  <link rel="alternate" hreflang="x-default" href="{SITE + page_path(path, DEFAULT_LANG)}">']
    )
    og_alternates = '\n'.join(
        f'  <meta property="og:locale:alternate" content="{OG_LOCALE[other]}">' for other in LANGS if other != lang
    )
    simple = {
        'lang': lang,
        'map_lang': lang,
        'canonical': canonical,
        'hreflang': hreflang,
        'og_locale': OG_LOCALE[lang],
        'og_locale_alternates': og_alternates,
        'lang_switch': lang_switch(path, lang, dict_),
        'lang_switch_menu': lang_switch(path, lang, dict_, 'lang-switch--menu'),
        'generated_note': f'Generated by tools/build_i18n.py from templates/{name}.html and '
                          f'translations/{lang}.json. Edit those files and rebuild; changes here are overwritten.',
    }

    def replace(match):
        kind, arg = match.group(1), match.group(2)
        if kind in ('t', 'json'):
            if arg not in dict_:
                sys.exit(f'{lang}/{name}: missing key "{arg}" used in {{{{{kind}:{arg}}}}}')
            value = one_line(dict_[arg])
            return html.escape(value, quote=True) if kind == 't' else json.dumps(value, ensure_ascii=False)[1:-1]
        if kind == 'page':
            return page_path(arg, lang)
        if kind in simple:
            return simple[kind]
        sys.exit(f'{name}: unknown placeholder {match.group(0)}')

    return PLACEHOLDER_RE.sub(replace, doc)


def build_page(name, path, lang, dict_):
    template = (ROOT / 'templates' / f'{name}.html').read_text(encoding='utf-8')
    doc = translate_elements(template, dict_, lang, name)
    doc = translate_attributes(doc, dict_, lang, name)
    doc = fill_placeholders(doc, dict_, lang, name, path)
    leftover = re.findall(r'data-i18n[\w-]*="|\{\{', doc)
    if leftover:
        sys.exit(f'{lang}/{name}: unprocessed template syntax left: {leftover[:3]}')
    target = output_file(name, lang)
    target.parent.mkdir(exist_ok=True)
    target.write_text(doc, encoding='utf-8')
    return target


def build_sitemap(today):
    home_template = (ROOT / 'templates' / 'index.html').read_text(encoding='utf-8')
    work_images = re.findall(r'class="works-link" href="(/images/inst/\d+\.webp)"', home_template)
    painting_images = re.findall(r'<img src="(/paintings/img/[^"]+)"', home_template)
    products = sorted({int(n) for n in re.findall(r'href="/paintings/product/(\d+)"', home_template)})

    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<!-- Generated by tools/build_i18n.py -->',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
        '        xmlns:xhtml="http://www.w3.org/1999/xhtml"',
        '        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ]
    for name, path in PAGES.items():
        for lang in LANGS:
            lines += ['  <url>', f'    <loc>{SITE + page_path(path, lang)}</loc>', f'    <lastmod>{today}</lastmod>']
            for other in LANGS:
                lines.append(f'    <xhtml:link rel="alternate" hreflang="{other}" href="{SITE + page_path(path, other)}"/>')
            lines.append(f'    <xhtml:link rel="alternate" hreflang="x-default" href="{SITE + page_path(path, DEFAULT_LANG)}"/>')
            if name == 'index' and lang == DEFAULT_LANG:
                for image in work_images + painting_images:
                    lines.append(f'    <image:image><image:loc>{SITE + image}</image:loc></image:image>')
            lines.append('  </url>')
    for loc in ['/paintings/'] + [f'/paintings/product/{n}' for n in products]:
        lines += ['  <url>', f'    <loc>{SITE + loc}</loc>', f'    <lastmod>{today}</lastmod>', '  </url>']
    lines.append('</urlset>')
    (ROOT / 'sitemap.xml').write_text('\n'.join(lines) + '\n', encoding='utf-8')
    return len(PAGES) * len(LANGS) + 1 + len(products)


def main():
    dicts = {lang: json.loads((ROOT / 'translations' / f'{lang}.json').read_text(encoding='utf-8')) for lang in LANGS}
    for name, path in PAGES.items():
        for lang in LANGS:
            target = build_page(name, path, lang, dicts[lang])
            print(f'  {page_path(path, lang):<12} -> {target.relative_to(ROOT)}')
    count = build_sitemap(datetime.date.today().isoformat())
    print(f'  sitemap.xml ({count} URLs)')
    for line in warnings:
        print('  warning:', line)


if __name__ == '__main__':
    main()
