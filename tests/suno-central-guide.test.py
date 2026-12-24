from pathlib import Path
import json

root=Path('.')
legacy_index=root/'Suno/index.html'
assert legacy_index.exists(), 'legacy Suno entry missing'
legacy=legacy_index.read_text()
assert '/suno/v6/' in legacy, 'legacy Suno entry does not redirect to the versioned V6 guide'

v6=root/'suno'/'v6'
assert (v6/'index.html').exists(), 'versioned V6 index missing'
text=(v6/'index.html').read_text()
assert 'FIX AUDIO QUALITY' in text, 'V6 audio quality panel missing'
assert (v6/'audio_fix_v6/index.html').exists(), 'V6 audio_fix_v6 destination missing'
versioned_audio=(v6/'audio_fix_v6/index.html').read_text()
assert 'Fix Audio Quality — LIL SYNN Suno V6' in versioned_audio, 'versioned V6 Audio Fix page title missing'
assert (v6/'content/manifest.json').exists(), 'V6 central guide manifest missing'
m=json.loads((v6/'content/manifest.json').read_text())
assert len(m['documents']) >= 9, f"expected complete V6 source document set, got {len(m['documents'])}"
for d in m['documents']:
    assert (v6/d['html']).exists(), f"missing rendered V6 document {d['html']}"
assert (v6/'create/prompt-lab.html').exists(), 'V6 prompt lab missing'
research=(v6/'research/index.html').read_text()
assert 'emojicombos.com' in research, 'V6 EmojiCombos link missing'
assert 'b073c28f-b338-4e07-a1fb-25aeb6342246' in research, 'V6 symbol example link missing'
assert '26937bed-2eae-47cd-92f4-63aa2bf07df0' in research, 'V6 random phrase example link missing'

v61=root/'suno'/'v6.1'
assert (v61/'index.html').exists(), 'V6.1 index missing'
assert (v61/'create/prompt-lab.html').exists(), 'V6.1 prompt lab missing'
assert (v61/'research/controlled-experimentation.html').exists(), 'V6.1 controlled experiment guide missing'
assert (v61/'master/index.html').exists(), 'V6.1 master guide missing'
v61_manifest=json.loads((v61/'content/manifest.json').read_text())
assert set(v61_manifest['modelFamily']) == {'v6.1','v6.1-wild'}, 'V6.1 model family metadata incomplete'
assert len(v61_manifest['documents']) >= 2, 'V6.1 content manifest is incomplete'
for d in v61_manifest['documents']:
    assert (v61/d['html']).exists(), f"missing V6.1 document {d['html']}"

idx=(root/'index2-final-fix.js').read_text()
assert 'top:-90px!important' in idx, 'top WebM assertion is stale'
template=(root/'template.html').read_text()
assert 'LS_BG_STARS.webm' in template, 'bottom WebM missing from canonical template'
print('PASS')
