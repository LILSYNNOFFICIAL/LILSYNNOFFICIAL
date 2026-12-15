// Character material pass (2026-12-05, Hark; owner: models must not look clay-like / "reverie-like").
// Measured cause (notes/takeover-report-2026-12-05.md): every runtime GLB has ONE PrincipledMaterial with a
// metallicRoughness texture whose roughness averages 0.79-0.91 for the people, no normal map, and actors.js cut
// environmentIntensity to 0.7. Very rough + no reflections + no edge light = matte clay.
// Fix, per character, keeping the texture's own variation (factors multiply the texture):
//   rough   - roughness multiplier (texture mean x rough = new mean)
//   metal   - metallic multiplier (kept near 1: real metal parts stay metal)
//   env     - environment (sky reflection) intensity
//   spec    - direct specular boost (PBR specularIntensity)
// plus a camera-following rim light that only touches character meshes (see installRimLight).
const B = window.BABYLON;

export const MATERIAL_TUNING = {
  // v2 2026-12-05 5:40 AM PT after owner compared with concept art ("waxy and dark"): v1 made skin/cloth too glossy
  // (waxy). Now people stay rough (cloth/skin), specular down, base colour brighter, soft self-fill, and Khronos
  // PBR Neutral tone mapping on characters so concept colours (lemon dress, purple tie, gold) are not muddied by ACES.
  // graphics pass 2 (2026-12-14, owner: he is too dark, he must read against every background): brighter base colour, a stronger
  // self-fill (the "lift" = his own albedo as a soft emissive, i.e. a character-only fill light at zero cost) and more sky reflection.
  // Was albedo 1.1, lift 0.12, env 1.1. Model, textures and mesh detail untouched (owner rule 2026-12-13).
  LIL_SYNN:        { rough: 0.9,  metal: 1.0, env: 1.35, spec: 0.9,  albedo: 1.22, lift: 0.22, sheen: 0.32, sheenColor: [0.78, 0.74, 1.0], neutral: 1 },
  GIRL:            { rough: 1.0,  metal: 1.0, env: 1.1,  spec: 0.45, albedo: 1.1,  lift: 0.2,  sheen: 0.5, neutral: 1 },
  SHADOW_MAN:      { rough: 0.85, metal: 1.0, env: 1.05, spec: 0.85, albedo: 1.1,  lift: 0.08, neutral: 1 },
  CAT:             { rough: 0.95, metal: 0.6, env: 1.0,  spec: 0.6,  albedo: 1.08, lift: 0.12, neutral: 1 },
  THE_KEEPER:      { rough: 0.85, metal: 1.0, env: 1.0,  spec: 0.8,  albedo: 1.08, lift: 0.1,  neutral: 1 },
  THE_SHARDWRIGHT: { rough: 0.75, metal: 1.0, env: 1.1,  spec: 1.0,  albedo: 1.08, lift: 0.1,  neutral: 1 },
  DRAGON:          { rough: 1.0,  metal: 1.0, env: 1.0,  spec: 1.0, noMip: 0 },   // already 0.35: only the env fix
  WHALE:           { rough: 1.0,  metal: 1.0, env: 1.0,  spec: 1.0, noMip: 0 },   // already 0.32: only the env fix
};

export function tuneCharacterMaterials(name, meshes) {
  const t = MATERIAL_TUNING[name]; if (!t) return;
  const seen = new Set();
  for (const m of meshes) {
    const mt = m.material; if (!mt || seen.has(mt)) continue; seen.add(mt);
    if (!(mt instanceof B.PBRMaterial)) continue;
    mt.roughness = t.rough;              // multiplies the metallicRoughness texture's G channel
    mt.metallic = t.metal;               // multiplies its B channel
    mt.environmentIntensity = t.env;
    mt.specularIntensity = t.spec;
    mt.enableSpecularAntiAliasing = true; // no sparkle on the phone's small screen
    mt.useRadianceOcclusion = true; mt.useHorizonOcclusion = true;
    mt.backFaceCulling = true;
    // v2 (owner 5:29 AM PT: "waxy and dark" vs the concept art): brighter base colour, soft fill from the
    // character's own colours (fakes skin/cloth light bounce so shadows are not black), optional cloth sheen.
    if (t.albedo) mt.albedoColor = new B.Color3(t.albedo, t.albedo, t.albedo);
    if (t.lift && mt.albedoTexture) {
      mt.emissiveTexture = mt.albedoTexture;
      mt.emissiveColor = t.liftColor ? new B.Color3(...t.liftColor) : new B.Color3(t.lift, t.lift, t.lift);
    }
    if (t.neutral) {  // characters keep their concept-art colours: Khronos PBR Neutral instead of ACES (ACES turns lemon yellow to mustard)
      if (!B._charIP) { const ip = new B.ImageProcessingConfiguration(); ip.toneMappingEnabled = true;
        ip.toneMappingType = B.ImageProcessingConfiguration.TONEMAPPING_KHR_PBR_NEUTRAL ?? 2; ip.exposure = 1.0; ip.contrast = 1.05; B._charIP = ip; }
      mt.imageProcessingConfiguration = B._charIP;
    }
    // owner 2026-12-12 5:31 AM PT "the females breasts change color": the runtime GLBs use an auto-UV atlas of hundreds of tiny
    // islands with dark gaps between them (no edge padding). With mipmaps, every halving of the texture blends neighbouring islands,
    // so as the camera pulls back (cutscene cuts, the phone's lower render scale) her chest and face took the yellow of the dress
    // islands beside them in the atlas, and the hair went blonde. The colour texture (also the emissive "lift") is now sampled
    // from the full-size image only (linear, no mip levels); the normal / roughness maps keep their mips. Measured in
    // tools/tests/girlchest.mjs (phone render scale, 0.75-7 m).
    if (t.noMip !== 0 && mt.albedoTexture) { const at = mt.albedoTexture; const fix = () => { try { at.updateSamplingMode(B.Texture.LINEAR_LINEAR ?? 2); } catch (e) {} };
      if (at.isReady && at.isReady()) fix(); else B.Texture.WhenAllReady([at], fix); }
    if (t.sheen) { mt.sheen.isEnabled = true; mt.sheen.intensity = t.sheen; mt.sheen.color = t.sheenColor ? new B.Color3(...t.sheenColor) : new B.Color3(1, 0.97, 0.9); mt.sheen.roughness = 0.5; }
  }
}

// Rim light: a directional light that always shines from behind the characters toward the camera (slightly from
// above), lighting only their silhouette edges. Character meshes only, so the world's look and cost do not change.
export function installRimLight(scene, getCamera, meshes) {
  let rim = scene.getLightByName('charRim');
  if (!rim) {
    rim = new B.DirectionalLight('charRim', new B.Vector3(0, -0.3, 1), scene);
    rim.intensity = 1.8; /* pass 2: was 1.35 (characters read darker than the world on LOW) */ rim.diffuse = new B.Color3(1.0, 0.82, 0.95); rim.specular = new B.Color3(1.0, 0.9, 1.0);
    rim.metadata = { global: true }; rim.includedOnlyMeshes = [];
    const d = new B.Vector3();
    scene.onBeforeRenderObservable.add(() => {
      const cam = getCamera(); if (!cam) return;
      const f = cam.getForwardRay(1).direction;            // camera looks along f; light travels back toward it
      d.set(-f.x, -0.35, -f.z); d.normalize(); rim.direction.copyFrom(d);
    });
  }
  for (const m of meshes) if (!rim.includedOnlyMeshes.includes(m)) rim.includedOnlyMeshes.push(m);
  rim.includedOnlyMeshes = rim.includedOnlyMeshes;          // re-assign so Babylon re-marks the meshes
  return rim;
}
