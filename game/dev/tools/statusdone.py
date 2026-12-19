#!/usr/bin/env python3
# statusdone.py: one call per finished piece keeps STATUS.md, status.json, README owner log, HANDOFF.md and WORKLIST.md in step.
# python3 tools/statusdone.py --match "<start of the REMAINS line>" --done "<DONE line>" --n 169 --when "..." --ask "..." --row "..." --handoff "..." [--remains-new "<replacement REMAINS text>"]
import argparse, json, re, os
a = argparse.ArgumentParser()
for k in ['match', 'done', 'n', 'when', 'ask', 'row', 'handoff', 'remains_new', 'title']: a.add_argument('--' + k.replace('_', '-'), default=None)
o = a.parse_args(); D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def rw(p, f):
    p = os.path.join(D, p); s = open(p).read(); t = f(s); assert t != s, 'no change in ' + p; open(p, 'w').write(t)
# STATUS.md
def st(s):
    lines = s.split('\n'); out = []; rem_done = False
    for ln in lines:
        if o.match and ln.startswith('- [ ] ' + o.match):
            if o.remains_new: out.append('- [ ] ' + o.remains_new)
            rem_done = True; continue
        out.append(ln)
    s = '\n'.join(out); assert rem_done or not o.match, 'REMAINS line not found'
    if o.done:
        i = s.index('\n## REMAINS'); s = s[:i].rstrip('\n') + '\n- ' + o.done + '\n' + s[i:]
    s = re.sub(r'^Updated [^.]*\(Hark\)\.', 'Updated 2026-12-18 PT (Hark).', s, count=1, flags=re.M)
    return s
rw('STATUS.md', st)
# status.json
p = os.path.join(D, 'status.json'); d = json.load(open(p))
if o.match:
    keep = []
    for r in d['remaining_hark']:
        if r['item'].startswith(o.match):
            if o.remains_new: keep.append({'item': o.remains_new, 'who': r['who']})
        else: keep.append(r)
    d['remaining_hark'] = keep
if o.done: d['done'].append(o.done)
d['updated'] = '2026-12-18 PT'; json.dump(d, open(p, 'w'), indent=1, ensure_ascii=False); open(p, 'a').write('\n'); json.load(open(p))
# README owner log: newest row goes on top of the 165+ block (above the previous newest)
if o.n:
    def rd(s):
        prev = int(o.n) - 1; m = re.search(r'^\| %d \| ' % prev, s, flags=re.M); assert m, 'row %d not found' % prev
        return s[:m.start()] + '| %s | %s | %s |\n' % (o.n, o.ask, o.row) + s[m.start():]
    rw('README.md', rd)
if o.handoff:
    rw('HANDOFF.md', lambda s: s.replace('Update both whenever status changes.\n\n', 'Update both whenever status changes.\n\n## %s\n%s\n\n' % (o.title, o.handoff), 1))
    rw('WORKLIST.md', lambda s: s.replace('older unchecked lines below are history unless STATUS.md lists them.\n\n', 'older unchecked lines below are history unless STATUS.md lists them.\n\n- [x] README %s: %s\n' % (o.n, o.done or o.handoff[:200]), 1))
print('ok')
