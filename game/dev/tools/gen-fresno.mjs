// ROAD TO HER: build data/fresno-map.json from OpenStreetMap (© OpenStreetMap contributors, ODbL) for the secret Fresno level (1002).
// Owner 2026-12-07 5:18 PM PT: "VAN NESS IS A WOODSEY AREA WITH TONS OF PINE TREES - ... VIEW STREET MAPS OF ALL OF FRESNO TO UNDERSTAND
// WHAT EVERY STREET, EVERY BUILDING AND EVERY HOUSE LOOKS LIKE - THIS IS GONNA BE A VERY LARGE MAP TO EXPLORE".
// Input: an Overpass JSON export (out geom) of highways, buildings, waterways and water. Usage: node tools/gen-fresno.mjs <osm.json>
// Fetch (Overpass mirror that answered from the sandbox on 2026-12-07): POST data=<query> to https://maps.mail.ru/osm/tools/overpass/api/interpreter
//   [out:json];(way["highway"](S,W,N,E);way["building"](S,W,N,E);way["waterway"](S,W,N,E);way["natural"="water"](S,W,N,E););out geom;
//   current box: S 36.765, W -119.835, N 36.812, E -119.785 (Shields to Shaw, west of Palm to Blackstone).
// Frame: 1 unit = 1 metre, origin = N Van Ness Blvd at Shields Ave (start of Christmas Tree Lane), +z = north, +x = east.
import fs from 'fs';
const src = process.argv[2]; const d = JSON.parse(fs.readFileSync(src, 'utf8')); const E = d.elements;
const msSrc = process.argv[3]; // Microsoft Global ML Building Footprints (ODbL), quadkey 023010323 filtered to the box: one GeoJSON feature per line
const BOXLL = (process.env.BOX || '-119.848,36.746,-119.783,36.814').split(',').map(Number);
const LAT0 = 36.77963, LON0_GUESS = -119.808;
const ky = 110540, kx = 111320 * Math.cos(LAT0 * Math.PI / 180);
// origin: the Van Ness Blvd vertex closest to Shields latitude
let best = null; for (const w of E) if (w.tags && w.tags.name === 'North Van Ness Boulevard') for (const p of w.geometry) { const dd = Math.abs(p.lat - LAT0) + Math.abs(p.lon - LON0_GUESS) * 0.2; if (!best || dd < best.dd) best = { dd, lat: p.lat, lon: p.lon }; }
const lat0 = best.lat, lon0 = best.lon;
const P = p => [Math.round((p.lon - lon0) * kx * 10) / 10, Math.round((p.lat - lat0) * ky * 10) / 10];
const WID = { motorway: 14, motorway_link: 7, trunk: 12, primary: 13, primary_link: 7, secondary: 11, secondary_link: 6, tertiary: 9, tertiary_link: 6, residential: 8, unclassified: 7, living_street: 6, service: 4.5, footway: 1.8, path: 1.6, cycleway: 2, steps: 2, pedestrian: 4, track: 3, construction: 7 };
const BOX = BOXLL.map((v, i) => i % 2 ? (v - lat0) * ky : (v - lon0) * kx); // clip to the fetched box
const inBox = q => q[0] > BOX[0] - 20 && q[0] < BOX[2] + 20 && q[1] > BOX[1] - 20 && q[1] < BOX[3] + 20;
const clipRuns = pts => { const runs = []; let cur = []; for (const q of pts) { if (inBox(q)) cur.push(q); else { if (cur.length > 1) runs.push(cur); cur = []; } } if (cur.length > 1) runs.push(cur); return runs; };
const roads = [], bld = [], water = [], waterways = []; const names = new Set();
for (const w of E) { const t = w.tags || {}; if (!w.geometry) continue; const pts = w.geometry.map(P);
  if (t.highway && WID[t.highway]) { const c = t.highway.replace('_link', ''); for (const run of clipRuns(pts)) roads.push({ c, w: WID[t.highway], n: t.name || '', p: run.flat() }); if (t.name) names.add(t.name); continue; }
  if (t.building) { if (!inBox(pts[0])) continue; // oriented rectangle that fits the footprint (rotating calipers over hull edges)
    const ring = pts.slice(0, -1); if (ring.length < 3) continue; let bestR = null;
    for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; const ang = Math.atan2(b[1] - a[1], b[0] - a[0]); const c = Math.cos(ang), s = Math.sin(ang);
      let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of ring) { const u = q[0] * c + q[1] * s, v = -q[0] * s + q[1] * c; x0 = Math.min(x0, u); x1 = Math.max(x1, u); z0 = Math.min(z0, v); z1 = Math.max(z1, v); }
      const area = (x1 - x0) * (z1 - z0); if (!bestR || area < bestR.area) { const u = (x0 + x1) / 2, v = (z0 + z1) / 2; bestR = { area, cx: u * c - v * s, cz: u * s + v * c, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, ang }; } }
    if (bestR.hw < 0.8 || bestR.hd < 0.8) continue;
    const lv = parseFloat(t['building:levels']) || 0, ht = parseFloat(t.height) || 0; const kind = { house: 0, residential: 0, detached: 0, yes: 0, garage: 3, shed: 3, roof: 4, retail: 1, commercial: 1, industrial: 1, apartments: 2, university: 5, school: 5, church: 6 }[t.building] ?? 0;
    const bigFoot = bestR.hw * bestR.hd * 4; const k2 = kind === 0 && bigFoot > 900 ? 1 : kind; // big "yes" buildings are commercial blocks
    const h = ht || (lv ? lv * 3.2 : k2 === 0 ? 3.4 : k2 === 3 ? 2.6 : k2 === 4 ? 4 : k2 === 2 ? 9 : k2 === 5 ? 8 : 6);
    bld.push([bestR.cx, bestR.cz, bestR.hw, bestR.hd, bestR.ang, h, k2].map((v, i) => i < 4 ? Math.round(v * 10) / 10 : i === 4 ? Math.round(v * 1000) / 1000 : Math.round(v * 10) / 10)); continue; }
  if (t.waterway) { for (const run of clipRuns(pts)) waterways.push({ w: t.waterway === 'canal' ? 9 : 3, n: t.name || '', p: run.flat() }); continue; }
  if (t.natural === 'water') water.push(pts.flat()); }

// ---- every house: Microsoft building footprints (ML-traced from aerial imagery, with heights) fill in what OSM lacks ----
// OSM outlines keep their tags (shop, school, church); an MS outline whose centre sits inside an OSM outline is dropped.
const rectOf = ring => { let bestR = null; for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; const ang = Math.atan2(b[1] - a[1], b[0] - a[0]); const c = Math.cos(ang), s = Math.sin(ang);
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of ring) { const u = q[0] * c + q[1] * s, v = -q[0] * s + q[1] * c; x0 = Math.min(x0, u); x1 = Math.max(x1, u); z0 = Math.min(z0, v); z1 = Math.max(z1, v); }
  const area = (x1 - x0) * (z1 - z0); if (!bestR || area < bestR.area) { const u = (x0 + x1) / 2, v = (z0 + z1) / 2; bestR = { area, cx: u * c - v * s, cz: u * s + v * c, hw: (x1 - x0) / 2, hd: (z1 - z0) / 2, ang }; } } return bestR; };
const inRect = (b, x, z) => { const c = Math.cos(b[4]), s = Math.sin(b[4]); const dx = x - b[0], dz = z - b[1]; return Math.abs(dx * c + dz * s) < b[2] && Math.abs(-dx * s + dz * c) < b[3]; };
const CELL = 60; const bgrid = new Map(); const gput = (x, z, v) => { const k = Math.floor(x / CELL) + ',' + Math.floor(z / CELL); if (!bgrid.has(k)) bgrid.set(k, []); bgrid.get(k).push(v); };
const gnear = (x, z) => { const out = []; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) out.push(...(bgrid.get((Math.floor(x / CELL) + i) + ',' + (Math.floor(z / CELL) + j)) || [])); return out; };
for (const b of bld) gput(b[0], b[1], b);
let msN = 0;
if (msSrc) for (const line of fs.readFileSync(msSrc, 'utf8').split('\n')) { if (!line.trim()) continue; const f = JSON.parse(line); const ring = f.geometry.coordinates[0].map(([lon, lat]) => P({ lon, lat })).slice(0, -1); if (ring.length < 3) continue;
  const R = rectOf(ring); if (R.hw < 1.2 || R.hd < 1.2) continue; if (!inBox([R.cx, R.cz])) continue; if (gnear(R.cx, R.cz).some(o => inRect(o, R.cx, R.cz))) continue;
  const foot = R.hw * R.hd * 4; const ht = f.properties.height > 0 ? f.properties.height : 0; const kind = foot > 1200 ? 1 : foot < 45 ? 3 : 8; // 8 = house outline from MS
  const h = kind === 8 ? Math.max(2.8, Math.min(ht || 3.6, 7.5)) : kind === 3 ? 2.6 : Math.max(4, Math.min(ht || 6, 40));
  const b = [R.cx, R.cz, R.hw, R.hd, R.ang, h, kind].map((v, i) => i < 4 ? Math.round(v * 10) / 10 : i === 4 ? Math.round(v * 1000) / 1000 : Math.round(v * 10) / 10); bld.push(b); gput(b[0], b[1], b); msN++; }
// which side faces the street (for windows, porch, lights): 1 = +v, -1 = -v, 2 = +u, -2 = -u
{ const rp = new Map(); for (const r of roads) { if (['footway', 'path', 'steps', 'cycleway', 'motorway'].includes(r.c)) continue; const p = r.p; for (let i = 0; i < p.length - 2; i += 2) { const len = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); for (let t = 0; t <= len; t += 5) { const x = p[i] + (p[i + 2] - p[i]) * t / len, z = p[i + 1] + (p[i + 3] - p[i + 1]) * t / len; const k = Math.floor(x / CELL) + ',' + Math.floor(z / CELL); if (!rp.has(k)) rp.set(k, []); rp.get(k).push([x, z]); } } }
  for (const b of bld) { let best = null, bd = 1e9; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of rp.get((Math.floor(b[0] / CELL) + i) + ',' + (Math.floor(b[1] / CELL) + j)) || []) { const dd = Math.hypot(q[0] - b[0], q[1] - b[1]); if (dd < bd) { bd = dd; best = q; } }
    if (!best) { b[7] = -1; continue; } const c = Math.cos(b[4]), s = Math.sin(b[4]); const dx = best[0] - b[0], dz = best[1] - b[1]; const u = dx * c + dz * s, v = -dx * s + dz * c; b[7] = Math.abs(v) / b[3] >= Math.abs(u) / b[2] ? (v > 0 ? 1 : -1) : (u > 0 ? 2 : -2); } }
// named places (businesses, schools, churches, parks): sign on the building they sit in, or at the point
const places = []; for (const w of E) { const t = w.tags || {}; if (!t.name || t.highway) continue; const cat = t.shop ? 'shop' : t.amenity || t.office && 'office' || t.tourism || t.craft && 'craft' || t.healthcare && 'health' || t.leisure; if (!cat) continue;
  let lat, lon; if (w.type === 'node') { lat = w.lat; lon = w.lon; } else if (w.geometry && w.geometry.length) { lat = w.geometry.reduce((a, p) => a + p.lat, 0) / w.geometry.length; lon = w.geometry.reduce((a, p) => a + p.lon, 0) / w.geometry.length; } else if (w.bounds) { lat = (w.bounds.minlat + w.bounds.maxlat) / 2; lon = (w.bounds.minlon + w.bounds.maxlon) / 2; } else continue;
  const [x, z] = P({ lat, lon }); if (!inBox([x, z])) continue; let bi = -1; const host = gnear(x, z).find(o => inRect(o, x, z)); if (host) bi = bld.indexOf(host); places.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10, t.name, cat, bi]); }
// rail lines and parks / golf / cemetery outlines (ground colour)
const rails = [], greens = []; for (const w of E) { const t = w.tags || {}; if (!w.geometry) continue; const pts = w.geometry.map(P); if (t.railway === 'rail') for (const run of clipRuns(pts)) rails.push(run.flat()); else if ((t.leisure && /park|golf_course|pitch|stadium|track/.test(t.leisure)) || (t.landuse && /cemetery|grass|recreation_ground/.test(t.landuse))) greens.push({ k: t.leisure || t.landuse, n: t.name || '', p: pts.flat() }); }
// the special house (owner 2026-12-07 5:26 PM PT): E Dayton Ave between Van Ness and Wishon, the second house on the left going east from Van Ness
const special = {}; { const segs = []; let wishonX = null; for (const r of roads) { if (r.n === 'East Dayton Avenue') for (let i = 0; i < r.p.length - 2; i += 2) segs.push(r.p.slice(i, i + 4)); if (r.n === 'North Wishon Avenue') for (let i = 0; i < r.p.length; i += 2) if (Math.abs(r.p[i + 1] - 600) < 900) wishonX = wishonX == null ? r.p[i] : (wishonX + r.p[i]) / 2; }
  const dz = x => { for (const q of segs) if ((x - q[0]) * (x - q[2]) <= 0) return q[1] + (q[3] - q[1]) * (x - q[0]) / ((q[2] - q[0]) || 1); return null; };
  const cand = bld.map((b, i) => [b, i]).filter(([b]) => { if (b[0] < 6 || (wishonX != null && b[0] > wishonX - 6)) return false; const zr = dz(b[0]); if (zr == null) return false; const off = b[1] - zr; return off > 6 && off < 45 && b[6] !== 3 && b[2] * b[3] * 4 > 70; }).sort((a, b) => a[0][0] - b[0][0]);
  // one house per lot: skip outbuildings that share a lot (centres within 12 m along the street)
  const lots = []; for (const c of cand) { if (lots.length && Math.abs(c[0][0] - lots[lots.length - 1][0][0]) < 12) { if (c[0][2] * c[0][3] > lots[lots.length - 1][0][2] * lots[lots.length - 1][0][3]) lots[lots.length - 1] = c; continue; } lots.push(c); }
  if (lots[1]) special.dayton = lots[1][1]; special.daytonLots = lots.slice(0, 4).map(l => [l[0][0], l[0][1]]); special.wishonX = wishonX; }
// 605 E Yale Ave (owner 2026-12-07 5:33 PM PT): Nominatim address point 36.7704681, -119.8038743; the building nearest it
{ const [ax, az] = P({ lat: 36.7704681, lon: -119.8038743 }); let bi = -1, bd = 1e9; bld.forEach((b, i) => { if (b[6] === 3) return; const d = Math.hypot(b[0] - ax, b[1] - az); if (d < bd) { bd = d; bi = i; } }); special.yale605 = bi; special.yale605Point = [ax, az]; special.yale605Dist = Math.round(bd * 10) / 10; }
console.log('ms', msN, 'places', places.length, 'rails', rails.length, 'greens', greens.length, 'special', JSON.stringify(special));
const all = [...roads.flatMap(r => r.p), ...bld.flatMap(b => [b[0], b[1]])]; let mx0 = 1e9, mx1 = -1e9, mz0 = 1e9, mz1 = -1e9; for (let i = 0; i < all.length; i += 2) { mx0 = Math.min(mx0, all[i]); mx1 = Math.max(mx1, all[i]); mz0 = Math.min(mz0, all[i + 1]); mz1 = Math.max(mz1, all[i + 1]); }
const out = { attribution: '© OpenStreetMap contributors (ODbL)', origin: { lat: lat0, lon: lon0, note: 'N Van Ness Blvd at Shields Ave' }, bounds: [Math.floor(mx0), Math.floor(mz0), Math.ceil(mx1), Math.ceil(mz1)], roads, buildings: bld, waterways, water, places, rails, greens, special, sources: ['OpenStreetMap contributors (ODbL)', 'Microsoft Global ML Building Footprints (ODbL)'] };
fs.writeFileSync(new URL('../assets/data/fresno-map.json', import.meta.url), JSON.stringify(out));
console.log('roads', roads.length, 'buildings', bld.length, 'waterways', waterways.length, 'water', water.length, 'bounds', out.bounds, 'names', names.size, 'bytes', JSON.stringify(out).length);
