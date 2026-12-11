#!/usr/bin/env python3
"""Copy the shared data files into the backend and frontend.

The backend and frontend are built from separate Docker contexts (./backend,
./frontend), so neither can read a file at the repo root. Each gets a generated
copy instead; scripts/check_themes.py fails if a copy ever drifts.

  shared/themes.json         theme registry
  shared/copy/copy.json      guest-facing copy per locale and religion variant
  shared/copy/scripture.json scripture entries (built by scripts/build_scripture.py)
  shared/photobooth.json     photobooth layouts: the frames' photo windows (photobooth.py, Photobooth page)
  shared/crawlers.txt        link-preview crawler user-agents (nginx map, Vite proxy, backend)
  packs/<id>/theme.json og   each pack's link-preview layout, template and fonts -> backend og_assets/
  src/fonts/pairings.js      each font pairing's names face -> backend og_assets/_pairings/

Usage: python3 scripts/sync_themes.py   (`make sync`, alias `make themes`)
"""
import json
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BACKEND = ROOT / 'backend' / 'apps' / 'invitations'
FRONTEND = ROOT / 'frontend' / 'src'

# canonical file -> generated copies
FILES = {
    ROOT / 'shared' / 'themes.json': [
        BACKEND / 'theme_registry.json',
        FRONTEND / 'themes' / 'registry.json',
    ],
    ROOT / 'shared' / 'copy' / 'copy.json': [
        BACKEND / 'copy_data' / 'copy.json',
        FRONTEND / 'copy' / 'copy.json',
    ],
    ROOT / 'shared' / 'copy' / 'scripture.json': [
        BACKEND / 'copy_data' / 'scripture.json',
        FRONTEND / 'copy' / 'scripture.json',
    ],
    ROOT / 'shared' / 'photobooth.json': [
        BACKEND / 'photobooth_layouts.json',
        FRONTEND / 'components' / 'photobooth' / 'layouts.json',
    ],
}

# Kept for scripts/check_themes.py and older call sites.
CANONICAL = ROOT / 'shared' / 'themes.json'
COPIES = FILES[CANONICAL]

MARKER = 'GENERATED from {src} by scripts/sync_themes.py — do not edit by hand.'


def pack_features(pack_id):
    """What the theme gallery filters on, read from the pack's own theme.json:
    the opening's barrier (curtain / gate / doors), its motion, whether it has
    painted figures and a berhijab version, and its scene art."""
    path = FRONTEND / 'themes' / 'packs' / pack_id / 'theme.json'
    if not pack_id or not path.exists():
        return None
    t = json.loads(path.read_text(encoding='utf-8'))
    slots = t.get('slots') or {}
    motion = t.get('motion') or {}
    return {
        'opening': (t.get('opening') or {}).get('veil'),
        'exit': motion.get('exit'),
        'signature': motion.get('signature') or [],
        'figures': any(k.startswith('figure-') for k in slots),
        'hijab': any(k.startswith('figure-') and k.endswith('-hijab') for k in slots),
        'attire': 'attire-bride' in slots or 'attire-groom' in slots,
        'interlude': 'scene-interlude' in slots,
        'closing': 'closing-scene' in slots,
    }


def render_copy(canonical=CANONICAL):
    """The exact bytes every copy of `canonical` must contain. The theme list
    also carries each pack's features (pack_features), derived, never edited."""
    data = json.loads(canonical.read_text(encoding='utf-8'))
    if canonical == CANONICAL:
        for t in data.get('themes', []):
            features = pack_features((t.get('pack') or {}).get('dir'))
            if features:
                t['features'] = features
    marker = MARKER.format(src=canonical.relative_to(ROOT))
    return json.dumps({'_generated': marker, **data}, indent=2, ensure_ascii=False) + '\n'


PACKS = FRONTEND / 'themes' / 'packs'
OG_ASSETS = BACKEND / 'og_assets'
OG_ROLES = ('names', 'label', 'text')
# Packs without an og block fall back to this generic Vowvella look (og.py),
# which borrows these fonts.
OG_GENERIC_FONTS = 'sage'
# The couple's font pairing (Invitation.font_choice) sets the names on the page,
# so it sets them in the link preview too. pairings.js is the list; pairings.css
# says which file each family is.
PAIRINGS_JS = FRONTEND / 'fonts' / 'pairings.js'
PAIRINGS_CSS = FRONTEND / 'fonts' / 'pairings.css'
PAIRING_FONTS = ROOT / 'frontend' / 'public' / 'fonts' / 'pairings'

CRAWLERS = ROOT / 'shared' / 'crawlers.txt'
CRAWLER_COPIES = {
    'json': [BACKEND / 'crawlers.json', ROOT / 'frontend' / 'crawlers.json'],
    'nginx': ROOT / 'nginx' / 'snippets' / 'og-crawlers.conf',
}


def crawler_patterns():
    return [line.strip() for line in CRAWLERS.read_text(encoding='utf-8').splitlines()
            if line.strip() and not line.startswith('#')]


def render_crawlers():
    """{path: exact text} for every generated crawler-list copy."""
    pats = crawler_patterns()
    marker = MARKER.format(src=CRAWLERS.relative_to(ROOT))
    out = {p: json.dumps({'_generated': marker, 'patterns': pats}, indent=2) + '\n' for p in CRAWLER_COPIES['json']}
    lines = [f'# {marker}', '# Included in the http context (default.conf.template).',
             'map $http_user_agent $og_crawler {', '    default 0;']
    lines += [f'    "~*{p.replace(chr(34), "")}" 1;' for p in pats] + ['}']
    out[CRAWLER_COPIES['nginx']] = '\n'.join(lines) + '\n'
    return out


def og_sources():
    """{pack id: (pack dir, og block)} for every pack with a link-preview layout."""
    out = {}
    for d in sorted(PACKS.iterdir()):
        manifest = d / 'theme.json'
        if d.name.startswith('_') or not manifest.exists():
            continue
        og = json.loads(manifest.read_text(encoding='utf-8')).get('og')
        if og:
            out[d.name] = (d, og)
    return out


def pairing_names_files():
    """{pairing id: woff2 file of its names family}. The weight a browser picks for
    regular text: 400 if the family has it, else the nearest heavier one."""
    import re
    faces = {}
    for fam, url, weight in re.findall(
            r"font-family: '([^']+)'; src: url\('/fonts/pairings/([^']+)'\)[^;]*; font-weight: (\d+)",
            PAIRINGS_CSS.read_text(encoding='utf-8')):
        faces.setdefault(fam, []).append((int(weight), url))
    out = {}
    for pid, fam in re.findall(r"\{ id: '([a-z0-9-]+)',[^}]*?names: \['([^']+)'", PAIRINGS_JS.read_text(encoding='utf-8')):
        weights = sorted(faces[fam], key=lambda wu: (wu[0] < 400, abs(wu[0] - 400)))
        out[pid] = weights[0][1]
    return out


def render_og():
    """{backend path: bytes} for every og_assets file: per pack an og.json
    (fonts renamed by role), template.jpg and <role>.woff2; plus _generic fonts."""
    files = {}
    for pack, (d, og) in og_sources().items():
        dest = OG_ASSETS / pack
        meta = {k: v for k, v in og.items() if k not in ('template', 'fonts')}
        meta['_generated'] = MARKER.format(src=(d / 'theme.json').relative_to(ROOT))
        files[dest / 'og.json'] = (json.dumps(meta, indent=2) + '\n').encode()
        files[dest / 'template.jpg'] = (d / og['template']).read_bytes()
        for role in OG_ROLES:
            files[dest / f'{role}.woff2'] = (d / og['fonts'][role]).read_bytes()
        # Photobooth frame (photobooth.py): the pack's corner and garland round a clear window.
        booth = json.loads((d / 'theme.json').read_text(encoding='utf-8')).get('photobooth')
        if booth:
            meta = {k: v for k, v in booth.items() if k not in ('corner', 'garland')}
            meta['_generated'] = MARKER.format(src=(d / 'theme.json').relative_to(ROOT))
            files[dest / 'frame.json'] = (json.dumps(meta, indent=2) + '\n').encode()
            for role in ('corner', 'garland'):
                if booth.get(role):
                    files[dest / f'frame-{role}.webp'] = (d / booth[role]).read_bytes()
    generic = og_sources().get(OG_GENERIC_FONTS)
    if generic:
        d, og = generic
        for role in OG_ROLES:
            files[OG_ASSETS / '_generic' / f'{role}.woff2'] = (d / og['fonts'][role]).read_bytes()
    # A shared shortlist's link preview (/tema?pilihan=a,b) shows the chosen covers:
    # the catalogue's preview stills, copied as they are (byte-stable for `make check`).
    for t in json.loads(CANONICAL.read_text(encoding='utf-8')).get('themes', []):
        src = ROOT / 'frontend' / 'public' / (t.get('previewImage') or '').lstrip('/')
        if t.get('status') != 'hidden' and src.suffix == '.webp' and src.is_file():
            files[OG_ASSETS / '_previews' / f"{t['id']}.webp"] = src.read_bytes()
    pairings = pairing_names_files()
    for name in sorted(set(pairings.values())):
        files[OG_ASSETS / '_pairings' / name] = (PAIRING_FONTS / name).read_bytes()
    marker = MARKER.format(src=PAIRINGS_JS.relative_to(ROOT))
    files[OG_ASSETS / '_pairings' / 'pairings.json'] = (
        json.dumps({'_generated': marker, **pairings}, indent=2) + '\n').encode()
    return files


def main():
    for canonical, copies in FILES.items():
        text = render_copy(canonical)
        for path in copies:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(text, encoding='utf-8')
            print(f'wrote {path.relative_to(ROOT)}')
    for path, text in render_crawlers().items():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding='utf-8')
        print(f'wrote {path.relative_to(ROOT)}')
    files = render_og()
    if OG_ASSETS.exists():   # drop assets of packs that no longer exist
        shutil.rmtree(OG_ASSETS)
    for path, data in files.items():
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    print(f'wrote {OG_ASSETS.relative_to(ROOT)}/ ({len(files)} files, {len(og_sources())} packs)')


if __name__ == '__main__':
    main()
