import { AssetBlueprintPart, BlueprintPartShape, Vector3Tuple } from '../shared-contracts/scene-types';

type PartOpts = Partial<Omit<AssetBlueprintPart, 'name' | 'shape' | 'position' | 'scale' | 'color'>>;

function p(
  name: string,
  shape: BlueprintPartShape,
  position: Vector3Tuple,
  scale: Vector3Tuple,
  color: string,
  opts: PartOpts = {}
): AssetBlueprintPart {
  return {
    name,
    shape,
    position,
    rotation: opts.rotation ?? [0, 0, 0],
    scale,
    color,
    roughness: opts.roughness ?? 0.65,
    metalness: opts.metalness ?? 0.04,
    ...opts,
  };
}

// Canonical 1.50m (150 cm) LilyAI chibi mascot blueprint with anatomical joint pivots
export const LILY_PARTS: AssetBlueprintPart[] = [
  p('legL', 'capsule', [-0.1, 0.36, 0], [0.14, 0.44, 0.14], '#fff5fa', { pivot: [-0.1, 0.58, 0], roughness: 0.72 }),
  p('legR', 'capsule', [0.1, 0.36, 0], [0.14, 0.44, 0.14], '#fde8dc', { pivot: [0.1, 0.58, 0], roughness: 0.62 }),
  p('garterL', 'torus', [-0.1, 0.51, 0], [0.15, 0.15, 0.08], '#f472b6', { rotation: [1.57, 0, 0], parent: 'legL' }),
  p('strapR', 'torus', [0.1, 0.46, 0], [0.15, 0.15, 0.07], '#f472b6', { rotation: [1.57, 0, 0], parent: 'legR' }),
  p('soleL', 'box', [-0.1, 0.04, 0.03], [0.16, 0.08, 0.25], '#f43f8e', { roughness: 0.42, parent: 'legL' }),
  p('shoeL', 'box', [-0.1, 0.13, 0.02], [0.15, 0.12, 0.22], '#ffffff', { roughness: 0.52, parent: 'legL' }),
  p('soleR', 'box', [0.1, 0.04, 0.03], [0.16, 0.08, 0.25], '#f43f8e', { roughness: 0.42, parent: 'legR' }),
  p('shoeR', 'box', [0.1, 0.13, 0.02], [0.15, 0.12, 0.22], '#ffffff', { roughness: 0.52, parent: 'legR' }),

  p('torso', 'cylinder', [0, 0.84, 0], [0.28, 0.3, 0.22], '#fff7fb', { pivot: [0, 0.68, 0], taper: 0.88, roughness: 0.72 }),
  p('choker', 'torus', [0, 1.0, 0], [0.14, 0.14, 0.07], '#f43f8e', { rotation: [1.57, 0, 0], parent: 'torso' }),
  p('skirtPetticoat', 'cylinder', [0, 0.59, 0], [0.52, 0.16, 0.46], '#ffffff', { taper: 0.58, roughness: 0.82, parent: 'torso' }),
  p('clothes', 'cylinder', [0, 0.64, 0], [0.48, 0.2, 0.42], '#f472b6', { taper: 0.54, tintable: true, roughness: 0.74, parent: 'torso' }),
  p('chestBow', 'box', [0, 0.9, 0.12], [0.22, 0.1, 0.06], '#ec4899', { tintable: true, roughness: 0.45, parent: 'torso' }),
  p('chestLily', 'octahedron', [0, 0.9, 0.15], [0.09, 0.09, 0.04], '#ffffff', { emissive: '#fbcfe8', emissiveIntensity: 0.2, parent: 'torso' }),
  p('backBow', 'box', [0, 0.72, -0.17], [0.24, 0.12, 0.07], '#ec4899', { tintable: true, roughness: 0.45, parent: 'torso' }),
  p('ribbonTailL', 'box', [-0.17, 0.48, -0.16], [0.11, 0.44, 0.03], '#f472b6', { pivot: [-0.06, 0.7, -0.17], rotation: [0.15, 0.15, -0.24], tintable: true, parent: 'torso' }),
  p('ribbonTailR', 'box', [0.17, 0.48, -0.16], [0.11, 0.44, 0.03], '#f472b6', { pivot: [0.06, 0.7, -0.17], rotation: [0.15, -0.15, 0.24], tintable: true, parent: 'torso' }),

  p('armL', 'capsule', [-0.22, 0.84, 0.03], [0.11, 0.28, 0.11], '#fde8dc', { pivot: [-0.14, 0.94, 0.01], rotation: [0.18, 0, 0.42], roughness: 0.62 }),
  p('sleeveL', 'cylinder', [-0.2, 0.86, 0.02], [0.13, 0.16, 0.13], '#ffffff', { taper: 0.75, rotation: [0.18, 0, 0.42], roughness: 0.78, parent: 'armL' }),
  p('armR', 'capsule', [0.21, 0.85, 0.03], [0.11, 0.28, 0.11], '#fde8dc', { pivot: [0.14, 0.94, 0.01], rotation: [0.22, 0, -0.36], roughness: 0.62 }),
  p('sleeveR', 'cylinder', [0.2, 0.87, 0.02], [0.13, 0.16, 0.13], '#ffffff', { taper: 0.75, rotation: [0.22, 0, -0.36], roughness: 0.78, parent: 'armR' }),

  p('head', 'sphere', [0, 1.22, 0], [0.5, 0.46, 0.46], '#fde8dc', { pivot: [0, 1.0, 0], roughness: 0.58 }),
  p('eyeL', 'sphere', [-0.105, 1.2, 0.2], [0.1, 0.13, 0.05], '#db2777', { parent: 'head', roughness: 0.14, emissive: '#f43f8e', emissiveIntensity: 0.35 }),
  p('eyeR', 'sphere', [0.105, 1.2, 0.2], [0.1, 0.13, 0.05], '#db2777', { parent: 'head', roughness: 0.14, emissive: '#f43f8e', emissiveIntensity: 0.35 }),
  p('blushL', 'sphere', [-0.16, 1.13, 0.18], [0.075, 0.038, 0.03], '#fda4af', { parent: 'head' }),
  p('blushR', 'sphere', [0.16, 1.13, 0.18], [0.075, 0.038, 0.03], '#fda4af', { parent: 'head' }),
  p('mouth', 'sphere', [0, 1.1, 0.215], [0.055, 0.04, 0.025], '#fb7185', { parent: 'head' }),

  p('hairTop', 'sphere', [0, 1.28, -0.02], [0.54, 0.44, 0.5], '#ff9ad0', { tintable: true, roughness: 0.44, parent: 'head' }),
  p('hairBangs', 'cone', [0, 1.33, 0.14], [0.42, 0.24, 0.18], '#ff9ad0', { rotation: [2.55, 0, 0], tintable: true, roughness: 0.44, parent: 'head' }),
  p('ahoge', 'torus', [-0.03, 1.5, 0], [0.1, 0.1, 0.05], '#ff9ad0', { pivot: [-0.01, 1.46, 0], rotation: [0.2, 0.4, 0.7], tintable: true, roughness: 0.44, parent: 'head' }),
  p('hairTwinL', 'capsule', [-0.31, 1.1, -0.03], [0.19, 0.52, 0.19], '#ff85c8', { pivot: [-0.24, 1.34, 0.02], rotation: [0.06, 0, -0.26], tintable: true, roughness: 0.44, parent: 'head' }),
  p('hairTwinR', 'capsule', [0.31, 1.1, -0.03], [0.19, 0.52, 0.19], '#ff85c8', { pivot: [0.24, 1.34, 0.02], rotation: [0.06, 0, 0.26], tintable: true, roughness: 0.44, parent: 'head' }),
  p('bowL', 'box', [-0.24, 1.34, 0.02], [0.15, 0.09, 0.06], '#ec4899', { rotation: [0, 0.25, 0.32], roughness: 0.42, parent: 'head' }),
  p('bowR', 'box', [0.24, 1.34, 0.02], [0.15, 0.09, 0.06], '#ec4899', { rotation: [0, -0.25, -0.32], roughness: 0.42, parent: 'head' }),
  p('lilyFlower', 'octahedron', [0.15, 1.4, 0.15], [0.16, 0.16, 0.05], '#ffffff', { rotation: [-0.35, 0.35, 0.2], emissive: '#fbcfe8', emissiveIntensity: 0.22, roughness: 0.35, parent: 'head' }),
  p('lilyCore', 'sphere', [0.155, 1.4, 0.165], [0.048, 0.048, 0.048], '#f43f8e', { emissive: '#ec4899', emissiveIntensity: 0.3, roughness: 0.3, parent: 'head' }),
  p('hairClip', 'box', [0.165, 1.28, 0.195], [0.08, 0.032, 0.025], '#ffffff', { rotation: [0, 0.4, -0.15], roughness: 0.25, parent: 'head' }),
];
