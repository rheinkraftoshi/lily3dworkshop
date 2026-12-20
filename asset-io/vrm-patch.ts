const GLB_MAGIC = 0x46546c67; // 'glTF'
const CHUNK_JSON = 0x4e4f534a; // 'JSON'

/** A new color for one material, in linear RGB (0..1), as Three.js holds it. */
export interface VrmColorChange {
  name: string;
  base: [number, number, number];
  shade: [number, number, number];
}

export interface VrmPatchResult {
  bytes: Uint8Array;
  vrmVersion: '0' | '1';
  patchedMaterials: string[];
  skippedMaterials: string[];
}

interface GlbChunk {
  type: number;
  data: Uint8Array;
}

interface GltfMaterialJson {
  name?: string;
  pbrMetallicRoughness?: { baseColorFactor?: number[] };
  extensions?: { VRMC_materials_mtoon?: { shadeColorFactor?: number[] } } & Record<string, unknown>;
}

interface Vrm0MaterialProperty {
  name?: string;
  vectorProperties?: Record<string, number[]>;
}

interface GltfJson {
  materials?: GltfMaterialJson[];
  extensions?: {
    VRMC_vrm?: unknown;
    VRM?: { materialProperties?: Vrm0MaterialProperty[] };
  } & Record<string, unknown>;
}

function readChunks(bytes: Uint8Array): GlbChunk[] {
  if (bytes.byteLength < 20) throw new Error('This is not a GLB/VRM file.');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(0, true) !== GLB_MAGIC) throw new Error('This is not a GLB/VRM file.');
  if (view.getUint32(4, true) !== 2) throw new Error('Only glTF 2.0 files are supported.');
  const total = Math.min(view.getUint32(8, true), bytes.byteLength);

  const chunks: GlbChunk[] = [];
  let offset = 12;
  while (offset + 8 <= total) {
    const length = view.getUint32(offset, true);
    const type = view.getUint32(offset + 4, true);
    const start = offset + 8;
    if (start + length > total) throw new Error('The file is truncated.');
    chunks.push({ type, data: bytes.subarray(start, start + length) });
    offset = start + length;
  }
  if (chunks.length === 0 || chunks[0].type !== CHUNK_JSON) throw new Error('The file has no glTF JSON chunk.');
  return chunks;
}

function packChunks(chunks: GlbChunk[]): Uint8Array {
  const pads = chunks.map((chunk) => (4 - (chunk.data.byteLength % 4)) % 4);
  const total = 12 + chunks.reduce((sum, chunk, i) => sum + 8 + chunk.data.byteLength + pads[i], 0);
  const out = new Uint8Array(total);
  const view = new DataView(out.buffer);
  view.setUint32(0, GLB_MAGIC, true);
  view.setUint32(4, 2, true);
  view.setUint32(8, total, true);

  let offset = 12;
  chunks.forEach((chunk, i) => {
    view.setUint32(offset, chunk.data.byteLength + pads[i], true);
    view.setUint32(offset + 4, chunk.type, true);
    out.set(chunk.data, offset + 8);
    // JSON chunks are padded with spaces, every other chunk with zeros.
    if (chunk.type === CHUNK_JSON) out.fill(0x20, offset + 8 + chunk.data.byteLength, offset + 8 + chunk.data.byteLength + pads[i]);
    offset += 8 + chunk.data.byteLength + pads[i];
  });
  return out;
}

/** Linear to sRGB. VRM 0.x stores material colors in sRGB; VRM 1.0 and glTF store them linear. */
function linearToSrgb(c: number): number {
  const v = Math.min(1, Math.max(0, c));
  return v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
}

/**
 * Returns a copy of a .vrm file with new material colors written into its JSON, keeping the
 * binary data (meshes, textures, skeleton, spring bones) and all VRM metadata, including the
 * author and license, exactly as they were. With no changes the original bytes are returned.
 *
 * Materials are matched by name; every material with that name is updated.
 */
export function patchVrmColors(source: Uint8Array, changes: VrmColorChange[]): VrmPatchResult {
  const chunks = readChunks(source);
  let json: GltfJson;
  try {
    json = JSON.parse(new TextDecoder().decode(chunks[0].data)) as GltfJson;
  } catch {
    throw new Error('The glTF JSON in this file could not be read.');
  }

  const isV1 = Boolean(json.extensions?.VRMC_vrm);
  const isV0 = !isV1 && Boolean(json.extensions?.VRM);
  if (!isV1 && !isV0) throw new Error('This file does not contain VRM data.');
  const vrmVersion: '0' | '1' = isV1 ? '1' : '0';

  if (changes.length === 0) {
    return { bytes: source, vrmVersion, patchedMaterials: [], skippedMaterials: [] };
  }

  const materials = Array.isArray(json.materials) ? json.materials : [];
  const v0Properties = isV0 && Array.isArray(json.extensions?.VRM?.materialProperties)
    ? (json.extensions?.VRM?.materialProperties as Vrm0MaterialProperty[])
    : [];

  const patched: string[] = [];
  const skipped: string[] = [];
  for (const change of changes) {
    let matched = false;

    for (const material of materials) {
      if (material.name !== change.name) continue;
      matched = true;
      const pbr = material.pbrMetallicRoughness ?? (material.pbrMetallicRoughness = {});
      const alpha = pbr.baseColorFactor?.[3] ?? 1;
      pbr.baseColorFactor = [change.base[0], change.base[1], change.base[2], alpha];
      const mtoon = material.extensions?.VRMC_materials_mtoon;
      if (isV1 && mtoon) mtoon.shadeColorFactor = [change.shade[0], change.shade[1], change.shade[2]];
    }

    for (const property of v0Properties) {
      if (property.name !== change.name) continue;
      matched = true;
      const vectors = property.vectorProperties ?? (property.vectorProperties = {});
      const baseAlpha = vectors._Color?.[3] ?? 1;
      const shadeAlpha = vectors._ShadeColor?.[3] ?? 1;
      vectors._Color = [...change.base.map(linearToSrgb), baseAlpha];
      vectors._ShadeColor = [...change.shade.map(linearToSrgb), shadeAlpha];
    }

    (matched ? patched : skipped).push(change.name);
  }

  const encoded = new TextEncoder().encode(JSON.stringify(json));
  const rebuilt: GlbChunk[] = [{ type: CHUNK_JSON, data: encoded }, ...chunks.slice(1)];
  return { bytes: packChunks(rebuilt), vrmVersion, patchedMaterials: patched, skippedMaterials: skipped };
}
