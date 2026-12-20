import * as THREE from 'three';
import type { MToonMaterial, VRM } from '@pixiv/three-vrm';
import type { VrmColorChange } from '../asset-io/vrm-patch';
import type { VrmMaterialSlot } from '../shared-contracts/scene-types';

interface OriginalColors {
  base: THREE.Color;
  shade: THREE.Color;
}

// What each material looked like when it was loaded, so a tint can be undone and the shade color
// can follow the base color.
const originals = new WeakMap<object, OriginalColors>();

function isEditableMToon(material: unknown): material is MToonMaterial {
  if (!material || typeof material !== 'object') return false;
  const candidate = material as { shadeColorFactor?: unknown; color?: unknown; isOutline?: boolean };
  return Boolean(candidate.shadeColorFactor) && Boolean(candidate.color) && candidate.isOutline !== true;
}

function collectMaterials(vrm: VRM): MToonMaterial[] {
  const found: MToonMaterial[] = [];
  vrm.scene.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh) return;
    const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const material of list) {
      if (isEditableMToon(material) && !found.includes(material)) found.push(material);
    }
  });
  return found;
}

function originalsOf(material: MToonMaterial): OriginalColors {
  let saved = originals.get(material);
  if (!saved) {
    saved = { base: material.color.clone(), shade: material.shadeColorFactor.clone() };
    originals.set(material, saved);
  }
  return saved;
}

/** The shade (shadow) color keeps the same per-channel ratio to the base color that the model had. */
function shadeFor(saved: OriginalColors, base: THREE.Color): THREE.Color {
  const ratio = (shade: number, lit: number) => (lit > 0.02 ? Math.min(1.5, shade / lit) : 0.8);
  return new THREE.Color(
    Math.min(1, base.r * ratio(saved.shade.r, saved.base.r)),
    Math.min(1, base.g * ratio(saved.shade.g, saved.base.g)),
    Math.min(1, base.b * ratio(saved.shade.b, saved.base.b))
  );
}

/** Named, editable materials of a VRM, with their original base color as sRGB hex. Call at import time. */
export function listVrmMaterialSlots(vrm: VRM): VrmMaterialSlot[] {
  const seen = new Set<string>();
  const slots: VrmMaterialSlot[] = [];
  for (const material of collectMaterials(vrm)) {
    const name = material.name;
    if (!name || seen.has(name)) continue;
    seen.add(name);
    slots.push({ name, color: `#${originalsOf(material).base.getHexString()}` });
  }
  return slots;
}

/** Applies saved tints (material name to #rrggbb); materials without one go back to their original colors. */
export function applyVrmMaterialColors(vrm: VRM, overrides: Record<string, string> | undefined): void {
  for (const material of collectMaterials(vrm)) {
    const saved = originalsOf(material);
    const hex = overrides?.[material.name];
    if (hex && /^#[0-9a-fA-F]{6}$/.test(hex)) {
      const base = new THREE.Color(hex);
      material.color.copy(base);
      material.shadeColorFactor.copy(shadeFor(saved, base));
    } else {
      material.color.copy(saved.base);
      material.shadeColorFactor.copy(saved.shade);
    }
  }
}

/** Materials whose colors currently differ from the file, as linear RGB for the exporter. */
export function collectVrmColorChanges(vrm: VRM): VrmColorChange[] {
  const seen = new Set<string>();
  const changes: VrmColorChange[] = [];
  for (const material of collectMaterials(vrm)) {
    const name = material.name;
    if (!name || seen.has(name)) continue;
    seen.add(name);
    const saved = originalsOf(material);
    if (material.color.equals(saved.base) && material.shadeColorFactor.equals(saved.shade)) continue;
    changes.push({
      name,
      base: [material.color.r, material.color.g, material.color.b],
      shade: [material.shadeColorFactor.r, material.shadeColorFactor.g, material.shadeColorFactor.b],
    });
  }
  return changes;
}
