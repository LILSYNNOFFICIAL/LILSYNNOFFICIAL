// Quality tiers + automatic adjustment from measured frame rate.
export const TIERS = {
  low:    { name: 'low',    pixelRatio: 0.75, msaa: 0, smaa: true,  ao: false, bloom: true,  shadowSize: 1024, shadowRadius: 2, grass: 22000, flowers: 600,  treeDensity: 0.5, particles: 150 },
  medium: { name: 'medium', pixelRatio: 1.0,  msaa: 0, smaa: true,  ao: false, bloom: true,  shadowSize: 2048, shadowRadius: 3, grass: 50000, flowers: 1200, treeDensity: 0.75, particles: 300 },
  high:   { name: 'high',   pixelRatio: 1.0,  msaa: 4, smaa: false, ao: true,  bloom: true,  shadowSize: 2048, shadowRadius: 4, grass: 90000, flowers: 2000, treeDensity: 1.0, particles: 500 },
  ultra:  { name: 'ultra',  pixelRatio: 1.5,  msaa: 4, smaa: false, ao: true,  bloom: true,  shadowSize: 4096, shadowRadius: 4, grass: 140000, flowers: 3000, treeDensity: 1.0, particles: 700 },
};
export const ORDER = ['low', 'medium', 'high', 'ultra'];

export class Quality {
  constructor(initial, { auto = true } = {}) {
    this.tier = TIERS[initial] || TIERS.high;
    this.auto = auto;
    this.listeners = [];
    this._acc = 0; this._frames = 0; this._warm = 4; this._cool = 0;
    this.fps = 60;
  }
  static guess() {
    const q = new URLSearchParams(location.search).get('q');
    if (q && TIERS[q]) return q;
    const mobile = /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && innerWidth < 1100);
    return mobile ? 'low' : 'high';
  }
  onChange(fn) { this.listeners.push(fn); }
  set(name) {
    if (!TIERS[name] || TIERS[name] === this.tier) return;
    this.tier = TIERS[name];
    this.listeners.forEach((f) => f(this.tier));
  }
  step(dir) {
    const i = ORDER.indexOf(this.tier.name) + dir;
    if (i >= 0 && i < ORDER.length) this.set(ORDER[i]);
  }
  // call every frame with real (unclamped) delta seconds
  sample(dt) {
    this._acc += dt; this._frames++;
    if (this._acc < 2) return;
    this.fps = this._frames / this._acc; this._acc = 0; this._frames = 0;
    if (this._warm > 0) { this._warm--; return; }
    if (!this.auto) return;
    if (this._cool > 0) { this._cool--; return; }
    if (this.fps < 38) { this.step(-1); this._cool = 2; }
    else if (this.fps > 58 && this.tier.name !== 'ultra' && this.tier.name !== 'high') { this.step(1); this._cool = 5; }
  }
}
