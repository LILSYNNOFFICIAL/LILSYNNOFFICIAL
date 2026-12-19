#!/usr/bin/env python3
"""Doc bookkeeping for a finished item (Hark, README 180+). usage: python3 tools/docmark.py spec.json
spec = { "row": 180, "when": "...", "owner": "...", "result": "...",
         "readme_marks": [["<unique substring of a Remaining-items row>", "<new status cell>"]],
         "status_marks": [["<substring of a STATUS.md / status.json remaining item>", "<new status>"]],
         "status_done": ["line for DONE"], "handoff": "markdown body", "worklist": "line", "audit_note": "line" }
Run from game/dev. Edits README.md, STATUS.md, status.json, HANDOFF.md, WORKLIST.md, docs/AUDIT_2026-12-18.md."""
import json, sys, re
sp = json.load(open(sys.argv[1]))
R = open('README.md').read()
for sub, st in sp.get('readme_marks', []):
    lines = R.split('\n'); hit = 0
    for i, l in enumerate(lines):
        if l.startswith('|') and sub in l:
            cells = l.split('|')
            # status = the cell right after the first item cell
            cells[2] = ' ' + st + ' '; lines[i] = '|'.join(cells); hit += 1; break
    if not hit: print('README row not found:', sub)
    R = '\n'.join(lines)
if sp.get('row'):
    anchor = re.search(r'^\| %d \| 2026-12-18[^\n]*\n' % (sp['row'] - 1), R, re.M)
    rowtxt = '| %d | %s | %s |\n' % (sp['row'], sp['owner'], sp['result'])
    if ('| %d | 2026-12-18' % sp['row']) not in R:
        if anchor: R = R[:anchor.end()] + rowtxt + R[anchor.end():]
        else: print('owner log anchor not found for', sp['row'] - 1)
open('README.md', 'w').write(R)
S = open('STATUS.md').read()
for sub, st in sp.get('status_marks', []):
    m = re.search(r'^- \[ \] ([^\n]*%s[^\n]*)$' % re.escape(sub), S, re.M)
    if m: S = S[:m.start()] + '- [x] ' + re.sub(r'\((MISSING|PARTIAL|DOC|MISSING/PARTIAL|NOT RE-CHECKED)\)$', '', m.group(1)).rstrip() + ' (' + st + ')' + S[m.end():]
    else: print('STATUS item not found:', sub)
S = re.sub(r'^Updated [^\n]*', 'Updated 2026-12-18 night PT (Hark, building the Remaining items 12/18/26; README 180+). This is the one-page answer. Details live in HANDOFF.md (top entries), WORKLIST.md (top) and the README owner log. Machine copy for the Home panel: `status.json` (same folder). **Every run that changes status updates both files.**', S, count=1, flags=re.M)
for d in sp.get('status_done', []):
    S = S.replace('\n## REMAINS', '- ' + d + '\n\n## REMAINS', 1) if ('- ' + d) not in S else S
S = S.replace('\n\n- ' , '\n- ', 0)
open('STATUS.md', 'w').write(S)
J = json.load(open('status.json'))
J['updated'] = '2026-12-18 night PT (building Remaining items 12/18/26)'
for sub, st in sp.get('status_marks', []):
    for it in J['remaining_hark']:
        if sub in it['item']: it['status'] = st
for d in sp.get('status_done', []):
    if d not in J['done']: J['done'].append(d)
json.dump(J, open('status.json', 'w'), indent=1, ensure_ascii=False)
json.load(open('status.json'))
if sp.get('handoff'):
    H = open('HANDOFF.md').read(); i = H.index('\n## ')
    H = H[:i] + '\n' + sp['handoff'].rstrip() + '\n' + H[i:]; open('HANDOFF.md', 'w').write(H)
if sp.get('worklist'):
    W = open('WORKLIST.md').read(); i = W.index('\n- [')
    W = W[:i] + '\n- [x] ' + sp['worklist'] + W[i:]; open('WORKLIST.md', 'w').write(W)
if sp.get('audit_note'):
    A = open('docs/AUDIT_2026-12-18.md').read()
    if '## Build log after the audit' not in A: A += '\n\n## Build log after the audit (README 180+)\n'
    A += '- ' + sp['audit_note'] + '\n'; open('docs/AUDIT_2026-12-18.md', 'w').write(A)
print('docs updated')
