#!/usr/bin/env python3
"""Regenera src/data/exercises.json a partir de free-exercise-db (domini públic).

Ús:  python3 scripts/update-catalog.py
Només conserva els camps que fa servir l'app i descarta els estiraments.

Les traduccions (català/castellà) són a src/data/exercise-names.json, en format
{ id: [català, castellà, anglès] }. Si la base de dades afegeix exercicis nous, sortiran
en anglès fins que se n'afegeixi la traducció en aquell fitxer.
"""
import json
import pathlib
import urllib.request

SRC = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json'
OUT = pathlib.Path(__file__).resolve().parent.parent / 'src' / 'data' / 'exercises.json'
FIELDS = ('id', 'name', 'primaryMuscles', 'secondaryMuscles', 'equipment', 'category', 'level', 'images')

with urllib.request.urlopen(SRC, timeout=60) as r:
    data = json.load(r)

slim = [
    {k: e.get(k) for k in FIELDS}
    for e in data
    if e.get('category') != 'stretching'
]
slim.sort(key=lambda e: e['name'].lower())

OUT.write_text(json.dumps(slim, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print(f'{len(slim)} exercicis -> {OUT} ({OUT.stat().st_size // 1024} KB)')
