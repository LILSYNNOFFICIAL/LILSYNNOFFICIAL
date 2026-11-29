// Core engine: renderer, scene, loop, systems, loaders, atmosphere, collision.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { Quality } from './quality.js';
import { Post } from './post.js';
import { installAtmosphere } from './atmosphere.js';

export class Collision {
  constructor() { this.heightFn = () => 0; this.circles = []; this.waterFn = null; }
  setGround(fn) { this.heightFn = fn; }
  groundAt(x, z) { return this.heightFn(x, z); }
  addCircle(x, z, r, top = Infinity) { this.circles.push({ x, z, r, top }); }
  // push a point (radius pr) out of colliders; returns corrected {x,z}
  resolve(x, z, pr, y = 0) {
    for (const c of this.circles) {
      if (y > c.top) continue;
      const dx = x - c.x, dz = z - c.z, d2 = dx * dx + dz * dz, rr = c.r + pr;
      if (d2 < rr * rr && d2 > 1e-6) { const d = Math.sqrt(d2), k = (rr - d) / d; x += dx * k; z += dz * k; }
    }
    return { x, z };
  }
}

export class Engine {
  constructor(canvas, { assetBase = './assets/' } = {}) {
    this.assetBase = assetBase;
    this.quality = new Quality(Quality.guess(), { auto: !new URLSearchParams(location.search).has('q') });
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: true, preserveDrawingBuffer: new URLSearchParams(location.search).has('shot') });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping; // tone mapping happens in post
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer = renderer;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(55, innerWidth / innerHeight, 0.1, 3000);
    this.clock = new THREE.Clock();
    this.time = 0;
    this.systems = [];        // { update(dt, t, engine), order }
    this.collision = new Collision();
    this.post = new Post(renderer, this.scene, this.camera);
    this.look = {};
    const ktx2 = new KTX2Loader().setTranscoderPath(new URL('../../vendor/three/addons/libs/basis/', import.meta.url).href).detectSupport(renderer);
    const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(ktx2);
    this.loaders = { gltf, ktx2, hdr: new HDRLoader(), texture: new THREE.TextureLoader() };
    this._texCache = new Map();
    this.quality.onChange((t) => this.applyQuality(t));
    addEventListener('resize', () => this.resize());
  }

  // ---- asset helpers ----
  url(p) { return this.assetBase + p; }
  texture(p, { srgb = false, repeat = 1, anisotropy = 8 } = {}) {
    const key = p + srgb + repeat;
    if (this._texCache.has(key)) return this._texCache.get(key);
    const t = this.loaders.texture.load(this.url(p));
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat);
    t.anisotropy = Math.min(anisotropy, this.renderer.capabilities.getMaxAnisotropy());
    this._texCache.set(key, t);
    return t;
  }
  async gltf(p) { return this.loaders.gltf.loadAsync(this.url(p)); }
  async environment(p, { background = true, intensity = 1, bgIntensity = 1, blur = 0 } = {}) {
    const hdr = await this.loaders.hdr.loadAsync(this.url(p));
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const env = pmrem.fromEquirectangular(hdr).texture; pmrem.dispose();
    this.scene.environment = env; this.scene.environmentIntensity = intensity;
    if (background) { this.scene.background = hdr; this.scene.backgroundIntensity = bgIntensity; this.scene.backgroundBlurriness = blur; }
    return { hdr, env };
  }

  // ---- sun ----
  createSun({ direction = new THREE.Vector3(-0.6, 0.35, -0.7), color = 0xffd6a0, intensity = 3.2, range = 40 } = {}) {
    const sun = new THREE.DirectionalLight(color, intensity);
    sun.castShadow = true;
    const cam = sun.shadow.camera; cam.left = -range; cam.right = range; cam.top = range; cam.bottom = -range; cam.near = 1; cam.far = 260;
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
    this.sunDir = direction.clone().normalize();
    this.sun = sun; this.scene.add(sun, sun.target);
    this.applyShadowTier(this.quality.tier);
    return sun;
  }
  followSun(target) {
    if (!this.sun) return;
    const snap = 0.5; // texel-ish snapping reduces shimmer
    const tx = Math.round(target.x / snap) * snap, tz = Math.round(target.z / snap) * snap;
    this.sun.target.position.set(tx, target.y, tz);
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDir, 120);
  }
  applyShadowTier(t) {
    if (!this.sun) return;
    this.sun.shadow.mapSize.set(t.shadowSize, t.shadowSize);
    this.sun.shadow.radius = t.shadowRadius;
    if (this.sun.shadow.map) { this.sun.shadow.map.dispose(); this.sun.shadow.map = null; }
  }

  atmosphere(opts) { installAtmosphere(this, opts); }

  addSystem(sys, order = 0) { sys.order = order; this.systems.push(sys); this.systems.sort((a, b) => a.order - b.order); return sys; }
  removeSystem(sys) { this.systems = this.systems.filter((s) => s !== sys); }

  applyQuality(t) {
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * t.pixelRatio);
    this.applyShadowTier(t);
    this.post.build(t, this.look);
    this.resize();
    this.systems.forEach((s) => s.onQuality && s.onQuality(t));
    const q = document.getElementById('qual'); if (q) q.textContent = `quality: ${t.name}${this.quality.auto ? ' (auto)' : ''}`;
  }
  resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.post.setSize(w, h);
  }
  start() {
    this.applyQuality(this.quality.tier);
    const loop = () => {
      const raw = this.clock.getDelta();
      const dt = Math.min(raw, 1 / 20);
      this.time += dt;
      this.quality.sample(raw);
      for (const s of this.systems) s.update(dt, this.time, this);
      this.post.render(dt);
      this.frame = (this.frame || 0) + 1;
    };
    this.renderer.setAnimationLoop(loop);
  }
  // deterministic advance for screenshots / tests
  step(n = 1, dt = 1 / 60) {
    for (let i = 0; i < n; i++) { this.time += dt; for (const s of this.systems) s.update(dt, this.time, this); }
    this.post.render(dt);
  }
}
