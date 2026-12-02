// Graphics quality presets: low / medium / high / ultra, plus 'auto' (default) that picks by device.
// Saved in localStorage 'lsbh_quality'; '?q=low|medium|high|ultra' overrides for one visit (tests use ?q=low).
// main.js reads the returned Q object once at boot; changing the setting reloads from the title (applies next load from pause).
export const PRESETS = ['auto', 'low', 'medium', 'high', 'ultra'];
const LABEL = { auto: 'AUTO', low: 'LOW', medium: 'MEDIUM', high: 'HIGH', ultra: 'ULTRA' };
export const qualityLabel = (p) => LABEL[p] || 'AUTO';

export function detect(isMobile) {
  const mem = navigator.deviceMemory || 4, cores = navigator.hardwareConcurrency || 4;
  if (isMobile) return (mem >= 6 && cores >= 8) ? 'medium' : 'low';
  return 'high';
}
export function getPref() { try { const v = localStorage.getItem('lsbh_quality'); return PRESETS.includes(v) ? v : 'auto'; } catch (e) { return 'auto'; } }
export function setPref(p) { try { localStorage.setItem('lsbh_quality', p); } catch (e) {} }
export const nextPref = (p) => PRESETS[(PRESETS.indexOf(p) + 1) % PRESETS.length];

// Build Q. Field meanings (kept from the old Q so world/decor/rpg keep working):
// low = lighter geometry/particles · shadows/shadowSize · reflections (mirror ground) · pixelRatio cap · bloom strength
// bloomScale (bloom render scale) · msaa samples · aa ('fxaa' | 'smaa' | '') · grade (vignette + colour grade pass) · ao (GTAO ambient occlusion, ultra only)
export function makeQuality(isMobile, qParam) {
  const pref = ['low', 'medium', 'high', 'ultra'].includes(qParam) ? qParam : getPref();
  const preset = pref === 'auto' ? detect(isMobile) : pref;
  const dpr = devicePixelRatio || 1;
  const P = {
    low:    { low: true,  shadows: false, shadowSize: 512,  reflections: false, pixelRatio: Math.min(dpr, 1.0),  bloom: 0.6,  bloomScale: 0.5, msaa: 0, aa: 'fxaa', grade: false },
    medium: { low: true,  shadows: true,  shadowSize: 1024, reflections: false, pixelRatio: Math.min(dpr, 1.5),  bloom: 0.75, bloomScale: 0.5, msaa: 0, aa: 'fxaa', grade: true },
    high:   { low: false, shadows: true,  shadowSize: 2048, reflections: true,  pixelRatio: Math.min(dpr, 2),    bloom: 0.95, bloomScale: 1,   msaa: 4, aa: '',     grade: true },
    ultra:  { low: false, shadows: true,  shadowSize: 4096, reflections: true,  pixelRatio: Math.min(dpr, 2.5),  bloom: 1.0,  bloomScale: 1,   msaa: 4, aa: 'smaa', grade: true, ao: true },
  }[preset];
  return Object.assign({ preset, pref }, P);
}
