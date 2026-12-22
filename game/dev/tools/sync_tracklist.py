#!/usr/bin/env python3
"""ROAD TO HER: sync tracklist.json with LIL SYNN's public Google Drive folder (README 208, Hark 2026-12-21).

Keyless: reads Drive's public embedded folder view (https://drive.google.com/embeddedfolderview?id=<folder>) for the
root folder (source.driveFolderId in tracklist.json) and every subfolder, and keeps every AUDIO file it finds.
Rewrites game/dev/tracklist.json and game/tracklist.json:
  - keeps every top-level key and note (reserved ids: title / training / ending / credits / opening / finale)
  - keeps known tracks (id, title, file, folder, bytes) as they are, adds new audio files, drops ones gone from the folder
  - SAFETY: never drops a reserved id, and refuses to write if the listing looks broken (no audio found, or it would
    drop more than half of the current tracks), so a Drive hiccup cannot empty the game's music.
Exit code 0 always when nothing broke; prints CHANGED or UNCHANGED. Usage: python3 game/dev/tools/sync_tracklist.py [--dry]
The owner adds a song by putting the audio file in the "LIL SYNN" folder (or a subfolder) shared "Anyone with the link".
"""
import html, json, re, sys, time, urllib.request, os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
FILES = [os.path.join(ROOT, 'game', 'dev', 'tracklist.json'), os.path.join(ROOT, 'game', 'tracklist.json')]
AUDIO = re.compile(r'\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|webm)$', re.I)
SKIP_FOLDERS = re.compile(r'^(video|videos)$', re.I)   # the folder also holds music videos; the game plays audio only
RESERVED = ['titleTrackId', 'trainingTrackId', 'endingTrackId', 'creditsTrackId', 'openingTrackId', 'finaleTrackId']
UA = 'Mozilla/5.0 (X11; Linux x86_64) RoadToHer-tracklist-sync'

ENTRY = re.compile(r'<div class="flip-entry" id="entry-([A-Za-z0-9_-]+)".*?<a href="([^"]+)".*?<div class="flip-entry-title">(.*?)</div>', re.S)

def fetch(url, tries=3):
    for k in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept-Language': 'en'})
            with urllib.request.urlopen(req, timeout=30) as r:
                return r.read().decode('utf-8', 'replace')
        except Exception as e:
            if k == tries - 1: raise
            time.sleep(2 + 3 * k)

def list_folder(fid, path='', depth=0, out=None, seen=None):
    out = [] if out is None else out; seen = set() if seen is None else seen
    if fid in seen or depth > 6: return out
    seen.add(fid)
    page = fetch(f'https://drive.google.com/embeddedfolderview?id={fid}')
    if 'flip-entries' not in page: raise RuntimeError(f'folder {fid} ({path or "root"}) did not list (not public?)')
    for eid, href, title in ENTRY.findall(page):
        title = html.unescape(re.sub(r'<[^>]+>', '', title)).strip()
        if '/drive/folders/' in href:
            if SKIP_FOLDERS.match(title): continue
            list_folder(eid, f'{path}/{title}' if path else title, depth + 1, out, seen)
        elif AUDIO.search(title):
            out.append({'id': eid, 'title': AUDIO.sub('', title).strip(), 'file': title, 'folder': path or '(root)'})
    return out

def main():
    dry = '--dry' in sys.argv
    cur = json.load(open(FILES[0], encoding='utf-8'))
    folder = (cur.get('source') or {}).get('driveFolderId')
    if not folder: print('no source.driveFolderId'); return 1
    found = list_folder(folder)
    old = {t['id']: t for t in cur.get('tracks', [])}
    reserved = {cur.get(k) for k in RESERVED if cur.get(k)}
    if not found: print('SAFETY: no audio listed, not writing'); return 1
    fids = {t['id'] for t in found}
    dropped = [t for i, t in old.items() if i not in fids and i not in reserved]
    if len(dropped) > len(old) / 2: print(f'SAFETY: would drop {len(dropped)} of {len(old)} tracks, not writing'); return 1
    # keep the current order (small, readable diffs): known rows keep their metadata (bytes etc.) with file / folder refreshed,
    # rows gone from Drive drop out (reserved ids never), new audio is appended in Drive's order
    byid = {t['id']: t for t in found}; tracks = []
    for t in cur.get('tracks', []):
        f = byid.get(t['id'])
        if f: n = dict(t); n['folder'] = f['folder']; n['file'] = f['file']; tracks.append(n)
        elif t['id'] in reserved: tracks.append(t)
    tracks += [t for t in found if t['id'] not in old]
    added = [t for t in tracks if t['id'] not in old]
    same = [t['id'] for t in tracks] == [t['id'] for t in cur.get('tracks', [])] and all(old[t['id']] == t for t in tracks)
    print(json.dumps({'found': len(found), 'added': [t['file'] for t in added], 'dropped': [t.get('file') for t in dropped], 'total': len(tracks)}, ensure_ascii=False))
    if same: print('UNCHANGED'); return 0
    new = dict(cur); new['tracks'] = tracks
    src = dict(cur.get('source') or {}); src['synced'] = time.strftime('%Y-%m-%dT%H:%MZ', time.gmtime()); src['syncedBy'] = 'game/dev/tools/sync_tracklist.py (.github/workflows/sync-tracklist.yml)'; new['source'] = src
    if dry: print('CHANGED (dry run, not written)'); return 0
    body = json.dumps(new, indent=1, ensure_ascii=False) + '\n'
    for f in FILES:
        with open(f, 'w', encoding='utf-8') as fh: fh.write(body)
    print('CHANGED'); return 0

if __name__ == '__main__':
    sys.exit(main())
