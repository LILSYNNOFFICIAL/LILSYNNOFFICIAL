// ROAD TO HER · the heart song (2026-12-16, Hark; owner canon README owner log row 38, built as row 158).
// Canon: "each broken heart unlocks a few bars of Rescue You (Acoustic); at the concert the full song is the one the player rebuilt."
// The song is split into BARS pieces; the pieces rebuilt follow the share of PLACED broken hearts collected (hearts.js heartStatus,
// the same count The Mirror's last phase needs), so every heart moves it and a save that has every heart has the whole song, which
// is what the finale needs anyway. Pause menu -> Heart Song shows the pieces and plays the rebuilt part from the start of the real
// recording (its own <audio>, so the music bar's rotation is not touched). BARS = 36 is PROPOSED (owner can change it).
import { heartStatus } from './hearts.js';
import { Audio } from './audio.js';
import { Store } from './save.js';

export const BARS = 36;
export function heartSongBars(s) { const st = heartStatus(s); return { bars: st.need ? Math.floor(BARS * st.have / st.need) : 0, have: st.have, need: st.need }; }

let _el = null, _stopT = null, _fadeI = null;
export function stopHeartSong() { clearTimeout(_stopT); clearInterval(_fadeI); if (_el) { try { _el.pause(); } catch (e) {} } }
/** Play the rebuilt part (0 .. bars/BARS of the song). onState('loading' | 'playing' | 'done' | 'error', secs) */
export function playHeartSong(bars, onState = () => {}) {
  stopHeartSong(); const L = Audio.list; if (!L || !L.endingTrackId || bars <= 0) { onState('error'); return; }
  if (!_el) { _el = new window.Audio(); _el.preload = 'auto'; _el.crossOrigin = 'anonymous'; }
  const el = _el; const src = Audio.url(L.endingTrackId); if (el._src !== src) { el._src = src; el.src = src; }
  const S = Store.settings || {}; el.volume = Math.max(0, Math.min(1, (S.master ?? 1) * (S.music ?? 0.8))); onState('loading');
  const go = () => { const dur = isFinite(el.duration) && el.duration > 0 ? el.duration : 200; const secs = Math.max(4, dur * Math.min(1, bars / BARS));
    try { el.currentTime = 0; } catch (e) {} const p = el.play(); if (p && p.catch) p.catch(() => onState('error'));
    onState('playing', secs); const full = bars >= BARS;
    _stopT = setTimeout(() => { if (full) { onState('done'); return; } const v0 = el.volume; let k = 0; _fadeI = setInterval(() => { k++; el.volume = Math.max(0, v0 * (1 - k / 15)); if (k >= 15) { clearInterval(_fadeI); el.pause(); el.volume = v0; onState('done'); } }, 100); }, Math.max(0, secs - 1.5) * 1000); };
  if (el.readyState >= 1) go(); else { el.addEventListener('loadedmetadata', go, { once: true }); el.addEventListener('error', () => onState('error'), { once: true }); try { el.load(); } catch (e) {} }
}
/** HTML for the bar strip (filled pieces glow) */
export function barStrip(bars) { let h = '<div class="hsong-bars">'; for (let i = 0; i < BARS; i++) h += `<i class="${i < bars ? 'on' : ''}"></i>`; return h + '</div>'; }
