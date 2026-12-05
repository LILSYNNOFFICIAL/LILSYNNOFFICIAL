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
  LIL_SYNN:        { rough: 0.68, metal: 1.0, env: 1.0,  spec: 1.15 },   // 0.79 -> ~0.54
  GIRL:            { rough: 0.66, metal: 1.0, env: 1.0,  spec: 1.15 },   // 0.80 -> ~0.53
  SHADOW_MAN:      { rough: 0.62, metal: 1.0, env: 1.05, spec: 1.2  },   // 0.83 -> ~0.51 (glossier, more sinister)
  CAT:             { rough: 0.72, metal: 0.6, env: 0.95, spec: 1.1  },   // 0.91 -> ~0.66 (fur stays soft)
  THE_KEEPER:      { rough: 0.68, metal: 1.0, env: 1.0,  spec: 1.1  },   // 0.90 -> ~0.61
  THE_SHARDWRIGHT: { rough: 0.62, metal: 1.0, env: 1.1,  spec: 1.2  },   // 0.91 -> ~0.56 (crystal maker)
  DRAGON:          { rough: 1.0,  metal: 1.0, env: 1.0,  spec: 1.0  },   // already 0.35: only the env fix
  WHALE:           { rough: 1.0,  metal: 1.0, env: 1.0,  spec: 1.0  },   // already 0.32: only the env fix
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
  }
}

// Rim light: a directional light that always shines from behind the characters toward the camera (slightly from
// above), lighting only their silhouette edges. Character meshes only, so the world's look and cost do not change.
export function installRimLight(scene, getCamera, meshes) {
  let rim = scene.getLightByName('charRim');
  if (!rim) {
    rim = new B.DirectionalLight('charRim', new B.Vector3(0, -0.3, 1), scene);
    rim.intensity = 1.35; rim.diffuse = new B.Color3(1.0, 0.82, 0.95); rim.specular = new B.Color3(1.0, 0.9, 1.0);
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
