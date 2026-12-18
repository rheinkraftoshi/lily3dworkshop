const GLB_MAGIC = 0x46546c67; // 'glTF'
const CHUNK_TYPE_JSON = 0x4e4f534a; // 'JSON'
const MAX_JSON_BYTES = 16 * 1024 * 1024;

/** Required extensions the browser GLTFLoader in this studio has no decoder registered for. */
const UNSUPPORTED_REQUIRED_EXTENSIONS = new Set([
  'KHR_draco_mesh_compression',
  'EXT_meshopt_compression',
  'KHR_texture_basisu',
]);

export class GltfValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GltfValidationError';
  }
}

export interface GltfInspection {
  format: 'glb' | 'gltf';
  byteLength: number;
  /** Clip names as GLTFLoader will name them (unnamed clips become animation_<index>). */
  clipNames: string[];
  /** Clip lengths in seconds, read from the animation input accessors (0 when unknown). */
  clipDurations: number[];
  meshCount: number;
  nodeCount: number;
  isVrm: boolean;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function readJsonText(bytes: Uint8Array): { text: string; format: 'glb' | 'gltf' } {
  const decoder = new TextDecoder('utf-8');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  if (bytes.byteLength >= 12 && view.getUint32(0, true) === GLB_MAGIC) {
    const version = view.getUint32(4, true);
    if (version !== 2) throw new GltfValidationError(`Unsupported GLB version ${version}; only glTF 2.0 is supported.`);
    const declaredLength = view.getUint32(8, true);
    if (declaredLength > bytes.byteLength) throw new GltfValidationError('GLB file is truncated.');
    if (bytes.byteLength < 20) throw new GltfValidationError('GLB file has no JSON chunk.');
    const chunkLength = view.getUint32(12, true);
    const chunkType = view.getUint32(16, true);
    if (chunkType !== CHUNK_TYPE_JSON) throw new GltfValidationError('GLB file must start with a JSON chunk.');
    if (chunkLength > MAX_JSON_BYTES) throw new GltfValidationError('GLB JSON chunk is too large.');
    if (20 + chunkLength > bytes.byteLength) throw new GltfValidationError('GLB JSON chunk is truncated.');
    return { text: decoder.decode(bytes.subarray(20, 20 + chunkLength)), format: 'glb' };
  }

  if (bytes.byteLength > MAX_JSON_BYTES) {
    throw new GltfValidationError('File is not a GLB and is too large to be a self-contained .gltf.');
  }
  const text = decoder.decode(bytes).replace(/^\uFEFF/, '');
  if (!text.trimStart().startsWith('{')) {
    throw new GltfValidationError('Not a glTF/GLB file (missing the glTF header).');
  }
  return { text, format: 'gltf' };
}

function clipDuration(animation: unknown, accessors: unknown[]): number {
  if (!isRecord(animation)) return 0;
  let longest = 0;
  for (const sampler of asArray(animation.samplers)) {
    if (!isRecord(sampler) || typeof sampler.input !== 'number') continue;
    const accessor = accessors[sampler.input];
    if (!isRecord(accessor) || !Array.isArray(accessor.max)) continue;
    const end = accessor.max[0];
    if (typeof end === 'number' && Number.isFinite(end) && end > longest) longest = end;
  }
  return Number(longest.toFixed(3));
}

/**
 * Validates GLB / self-contained glTF bytes and summarizes them, without needing Three.js.
 * Rejects files the browser studio cannot load: wrong version, external file references,
 * and required compression extensions that have no decoder registered.
 */
export function inspectGltfBytes(bytes: Uint8Array): GltfInspection {
  const { text, format } = readJsonText(bytes);

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new GltfValidationError('glTF JSON could not be parsed.');
  }
  if (!isRecord(parsed)) throw new GltfValidationError('glTF JSON must be an object.');

  const asset = isRecord(parsed.asset) ? parsed.asset : null;
  if (!asset || typeof asset.version !== 'string' || !asset.version.startsWith('2')) {
    throw new GltfValidationError('Only glTF 2.0 assets are supported.');
  }

  for (const ext of asArray(parsed.extensionsRequired)) {
    if (typeof ext === 'string' && UNSUPPORTED_REQUIRED_EXTENSIONS.has(ext)) {
      throw new GltfValidationError(`Required extension ${ext} is not supported; export the model without compression.`);
    }
  }

  for (const list of [asArray(parsed.buffers), asArray(parsed.images)]) {
    for (const entry of list) {
      if (isRecord(entry) && typeof entry.uri === 'string' && !entry.uri.startsWith('data:')) {
        throw new GltfValidationError('External buffer/image files are not supported; import a self-contained .glb.');
      }
    }
  }

  const accessors = asArray(parsed.accessors);
  const animations = asArray(parsed.animations);
  const clipNames = animations.map((clip, index) => {
    const name = isRecord(clip) && typeof clip.name === 'string' ? clip.name : '';
    return name || `animation_${index}`;
  });
  const clipDurations = animations.map((clip) => clipDuration(clip, accessors));

  const extensions = isRecord(parsed.extensions) ? parsed.extensions : {};
  const isVrm = 'VRMC_vrm' in extensions || 'VRM' in extensions;

  return {
    format,
    byteLength: bytes.byteLength,
    clipNames,
    clipDurations,
    meshCount: asArray(parsed.meshes).length,
    nodeCount: asArray(parsed.nodes).length,
    isVrm,
  };
}
