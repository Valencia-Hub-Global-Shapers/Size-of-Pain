"""Check that the languages of the site stay in step.

Run from anywhere, with no dependencies:

    python3 scripts/check_i18n.py

It verifies that:

- the other dictionaries in i18n/ have exactly the keys of i18n/en.json,
  with the same {placeholders}, the same links and the same figures;
- every camp text in data/camps.json has a version in each
  i18n/camps.<lang>.json, again with the same figures;
- the English text written in the HTML pages (shown before the
  dictionaries load) is the same as in i18n/en.json;
- no text contains an em dash.

Figures are compared as digits only, so "1.1 million" matches
"1,1 millones". Numbers written as words are not compared.
"""

import html
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PAGES = ('index.html', 'map.html', 'numbers.html')
TRANSLATIONS = ('es', 'val', 'pl')
CAMP_FIELDS = (
    'place', 'type', 'summary', 'victims', 'victims_short', 'boundary_note',
)
VOID_TAGS = {'br', 'hr', 'img', 'input', 'link', 'meta'}
EM_DASH = '\u2014'


def load(path):
    """Return the parsed JSON file at a path relative to the repository."""
    return json.loads((ROOT / path).read_text(encoding='utf-8'))


def flatten(node, prefix=''):
    """Turn nested dictionaries into {'section.key': text}."""
    flat = {}
    for key, value in node.items():
        path = f'{prefix}{key}'
        if isinstance(value, dict):
            flat.update(flatten(value, f'{path}.'))
        else:
            flat[path] = value
    return flat


def figures(text):
    """Return the sorted numbers of a text, without separators."""
    plain = re.sub(r'<[^>]+>|\{\w+\}', ' ', text)
    found = re.findall(r'\d+(?:[.,\u00a0]\d+)*', plain)
    return sorted(re.sub(r'\D', '', number) for number in found)


def links(text):
    """Return the sorted link targets, ignoring the hub's ?lang= value."""
    targets = re.findall(r'href="([^"]+)"', text)
    return sorted(re.sub(r'\?lang=\w+', '', target) for target in targets)


def placeholders(text):
    """Return the placeholder names; {ofCity} counts as {city}."""
    names = re.findall(r'\{(\w+)\}', text)
    return {'city' if name == 'ofCity' else name for name in names}


def compare(label, english, translated):
    """Return the problems found in one translated text."""
    problems = []
    if not translated.strip():
        problems.append(f'{label}: empty')
    if EM_DASH in translated or EM_DASH in english:
        problems.append(f'{label}: contains an em dash')
    for name, extract in (
        ('figures', figures), ('links', links), ('placeholders', placeholders),
    ):
        if extract(english) != extract(translated):
            problems.append(
                f'{label}: {name} differ: '
                f'{extract(english)} / {extract(translated)}'
            )
    return problems


def compare_keys(label, english, translated):
    """Return a problem for each missing or unexpected key."""
    missing = [f'{label}: missing {key}' for key in english - translated]
    extra = [f'{label}: unexpected {key}' for key in translated - english]
    return sorted(missing + extra)


def check_dictionaries(english):
    """Compare the interface dictionaries with the English one."""
    problems = []
    for lang in TRANSLATIONS:
        translated = flatten(load(f'i18n/{lang}.json'))
        problems += compare_keys(lang, set(english), set(translated))
        for key in set(english) & set(translated):
            problems += compare(
                f'{lang} {key}', english[key], translated[key]
            )
    return problems


def camp_texts(camp, fields):
    """Return the texts of a camp that need a translation."""
    texts = {field: camp[field] for field in fields if field in camp}
    for kind, note in camp.get('layers', {}).items():
        text = note['text'] if isinstance(note, dict) else note
        texts[f'layers.{kind}'] = text
    for kind, label in camp.get('layer_labels', {}).items():
        texts[f'layer_labels.{kind}'] = label
    return texts


def check_camps():
    """Compare the camp translations with data/camps.json."""
    problems = []
    camps = {camp['id']: camp for camp in load('data/camps.json')['camps']}
    for lang in TRANSLATIONS:
        translations = load(f'i18n/camps.{lang}.json')
        problems += compare_keys(
            f'camps.{lang}', set(camps), set(translations)
        )
        for camp_id in set(camps) & set(translations):
            label = f'camps.{lang} {camp_id}'
            # The name is optional: most camps keep theirs.
            fields = CAMP_FIELDS
            if 'name' in translations[camp_id]:
                fields += ('name',)
            english = camp_texts(camps[camp_id], fields)
            translated = flatten(translations[camp_id])
            problems += compare_keys(label, set(english), set(translated))
            for key in set(english) & set(translated):
                problems += compare(
                    f'{label} {key}', english[key], translated[key]
                )
    return problems


class PageTexts(HTMLParser):
    """Collect the texts of a page that carry a data-i18n attribute."""

    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.texts = []
        self._open = []

    def handle_starttag(self, tag, attrs):
        self.handle_startendtag(tag, attrs)
        if tag not in VOID_TAGS:
            values = dict(attrs)
            key = values.get('data-i18n') or values.get('data-i18n-html')
            self._open.append((tag, key, []))

    def handle_startendtag(self, tag, attrs):
        self._append(self.get_starttag_text())
        values = dict(attrs)
        for pair in (values.get('data-i18n-attr') or '').split(','):
            if pair:
                name, key = pair.split(':')
                self.texts.append((key, values[name]))

    def handle_endtag(self, tag):
        name, key, parts = self._open.pop()
        if name != tag:
            raise ValueError(f'<{name}> closed by </{tag}>')
        if key:
            self.texts.append((key, ''.join(parts)))
        self._append(f'</{tag}>')

    def handle_data(self, data):
        self._append(data)

    def handle_entityref(self, name):
        self._append(f'&{name};')

    def handle_charref(self, name):
        self._append(f'&#{name};')

    def _append(self, text):
        for _, _, parts in self._open:
            parts.append(text)


def check_pages(english):
    """Compare the English text in the pages with i18n/en.json."""
    problems = []
    for page in PAGES:
        parser = PageTexts()
        parser.feed((ROOT / page).read_text(encoding='utf-8'))
        for key, text in parser.texts:
            if key not in english:
                problems.append(f'{page}: unknown key {key}')
            elif html.unescape(text) != html.unescape(english[key]):
                problems.append(f'{page}: {key} differs from i18n/en.json')
    return problems


def main():
    """Run every check and return the process exit code."""
    english = flatten(load('i18n/en.json'))
    problems = check_dictionaries(english) + check_camps()
    problems += check_pages(english)
    for problem in problems:
        print(problem)
    if problems:
        print(f'{len(problems)} problem(s) found.')
        return 1
    print('The languages are in step.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
