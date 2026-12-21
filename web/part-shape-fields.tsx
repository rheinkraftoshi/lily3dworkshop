import { useState } from 'react';
import { AssetBlueprintPart, BlueprintPartShape, PartDeform } from '../shared-contracts/scene-types';

// Limits match the MCP tool schemas (mcp-server/mcp-schemas.ts).
const MAX_PROFILE_POINTS = 40;
const MAX_OUTLINE_POINTS = 64;
const MAX_PATH_POINTS = 32;
const MAX_MESH_NUMBERS = 4500;
const MAX_INDEX_NUMBERS = 9000;

const isNum = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

function checkPoints(value: unknown, dims: 2 | 3, min: number, max: number): string | null {
  if (!Array.isArray(value)) return 'Expected a list of points.';
  if (value.length < min || value.length > max) return `Needs ${min} to ${max} points.`;
  for (const point of value) {
    if (!Array.isArray(point) || point.length !== dims || !point.every(isNum)) {
      return `Each point must be [${dims === 2 ? 'x, y' : 'x, y, z'}].`;
    }
  }
  return null;
}

function checkMesh(value: unknown): string | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return 'Expected { "positions": [...], "indices": [...] }.';
  }
  const mesh = value as { positions?: unknown; indices?: unknown };
  const positions = mesh.positions;
  if (!Array.isArray(positions) || !positions.every(isNum)) return 'positions must be a list of numbers.';
  if (positions.length < 9 || positions.length > MAX_MESH_NUMBERS || positions.length % 3 !== 0) {
    return 'positions needs 3 to 1500 vertices (x, y, z each).';
  }
  const vertexCount = positions.length / 3;
  if (mesh.indices === undefined) {
    return vertexCount % 3 === 0 ? null : 'Without indices, positions must hold whole triangles.';
  }
  const indices = mesh.indices;
  if (!Array.isArray(indices) || !indices.every((n) => Number.isInteger(n) && n >= 0)) {
    return 'indices must be whole numbers.';
  }
  if (indices.length < 3 || indices.length > MAX_INDEX_NUMBERS || indices.length % 3 !== 0) {
    return 'indices must be whole triangles (3 numbers each).';
  }
  if (indices.some((n) => n >= vertexCount)) return `indices must be below the vertex count (${vertexCount}).`;
  return null;
}

const checkProfile = (v: unknown) => checkPoints(v, 2, 2, MAX_PROFILE_POINTS);
const checkOutline = (v: unknown) => checkPoints(v, 2, 3, MAX_OUTLINE_POINTS);
const checkPath = (v: unknown) => checkPoints(v, 3, 2, MAX_PATH_POINTS);

/** Starting data for a shape the part did not have before, so a new lathe/extrude/tube/mesh is visible right away. */
export function shapeSeed(shape: BlueprintPartShape, part: AssetBlueprintPart): Partial<AssetBlueprintPart> {
  switch (shape) {
    case 'lathe':
      return part.profile
        ? {}
        : { profile: [[0.001, -0.5], [0.32, -0.5], [0.5, -0.15], [0.38, 0.2], [0.2, 0.38], [0.26, 0.5]] };
    case 'extrude':
      return {
        ...(part.outline ? {} : { outline: [[0.5, 0], [0.25, 0.43], [-0.25, 0.43], [-0.5, 0], [-0.25, -0.43], [0.25, -0.43]] as Array<[number, number]> }),
        ...(part.depth === undefined ? { depth: 0.2 } : {}),
      };
    case 'tube':
      return {
        ...(part.path ? {} : { path: [[0, -0.5, 0], [0.15, -0.15, 0], [-0.15, 0.15, 0], [0, 0.5, 0]] as Array<[number, number, number]> }),
        ...(part.radius === undefined ? { radius: 0.05 } : {}),
      };
    case 'mesh':
      return part.mesh
        ? {}
        : {
          mesh: {
            positions: [-0.5, -0.5, -0.5, 0.5, -0.5, -0.5, 0, -0.5, 0.5, 0, 0.5, 0],
            indices: [0, 1, 2, 0, 3, 1, 1, 3, 2, 2, 3, 0],
          },
        };
    default:
      return {};
  }
}

interface RangeFieldProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  digits?: number;
  onChange: (value: number) => void;
}

function RangeField({ label, value, min, max, step, digits = 2, onChange }: RangeFieldProps) {
  return (
    <label className="block space-y-1">
      <div className="flex justify-between text-[11px] text-slate-400">
        <span>{label}</span>
        <span className="font-mono-tabular text-slate-200">{value.toFixed(digits)}</span>
      </div>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number.parseFloat(e.target.value))}
        className="w-full accent-amber-500"
      />
    </label>
  );
}

interface JsonFieldProps<T> {
  label: string;
  hint: string;
  value: T | undefined;
  validate: (value: unknown) => string | null;
  onCommit: (value: T) => void;
}

// Edits a JSON value as text. Valid text is applied immediately; invalid text is kept and flagged
// without touching the part. The text follows the part when another part is selected.
function JsonField<T>({ label, hint, value, validate, onCommit }: JsonFieldProps<T>) {
  const serialized = JSON.stringify(value ?? null);
  const [syncedWith, setSyncedWith] = useState(serialized);
  const [text, setText] = useState(serialized);
  const [error, setError] = useState<string | null>(null);
  if (syncedWith !== serialized) {
    setSyncedWith(serialized);
    setText(serialized);
    setError(null);
  }

  const handleChange = (next: string) => {
    setText(next);
    let parsed: unknown;
    try {
      parsed = JSON.parse(next);
    } catch {
      setError('Not valid JSON yet.');
      return;
    }
    const problem = validate(parsed);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setSyncedWith(JSON.stringify(parsed));
    onCommit(parsed as T);
  };

  return (
    <label className="block space-y-1">
      <span className="text-[11px] text-slate-400">{label}</span>
      <textarea
        value={text}
        onChange={(e) => handleChange(e.target.value)}
        rows={4}
        spellCheck={false}
        aria-invalid={error ? true : undefined}
        className={`w-full px-2.5 py-1.5 text-[11px] font-mono-tabular bg-[#0e1219] border rounded-lg text-slate-100 focus:outline-none ${
          error ? 'border-red-500/70' : 'border-[#283040] focus:border-amber-400'
        }`}
      />
      <span className={`block text-[10px] ${error ? 'text-red-400' : 'text-slate-500'}`}>{error ?? hint}</span>
    </label>
  );
}

interface PartFieldGroupProps {
  part: AssetBlueprintPart;
  onChange: (updated: AssetBlueprintPart) => void;
}

/** Inputs that belong to the parametric shapes (lathe, extrude, tube, mesh). Renders nothing for the others. */
export function ShapeDataFields({ part, onChange }: PartFieldGroupProps) {
  switch (part.shape) {
    case 'lathe':
      return (
        <JsonField<Array<[number, number]>>
          label="Profile: [radius, y] points, bottom to top"
          hint="Revolved around the Y axis. 2 to 40 points; the shape is centered on its bounding box."
          value={part.profile} validate={checkProfile}
          onCommit={(profile) => onChange({ ...part, profile })}
        />
      );
    case 'extrude':
      return (
        <div className="space-y-3">
          <JsonField<Array<[number, number]>>
            label="Outline: closed polygon of [x, y] points"
            hint="3 to 64 points; the shape is centered on its bounding box."
            value={part.outline} validate={checkOutline}
            onCommit={(outline) => onChange({ ...part, outline })}
          />
          <RangeField label="Depth" value={part.depth ?? 0.2} min={0.01} max={2} step={0.01} onChange={(depth) => onChange({ ...part, depth })} />
          <RangeField label="Bevel" value={part.bevel ?? 0} min={0} max={0.3} step={0.01} onChange={(bevel) => onChange({ ...part, bevel })} />
        </div>
      );
    case 'tube':
      return (
        <div className="space-y-3">
          <JsonField<Array<[number, number, number]>>
            label="Path: [x, y, z] spline points"
            hint="2 to 32 points, relative to the part position (set position to 0, 0, 0 to use them as-is)."
            value={part.path} validate={checkPath}
            onCommit={(path) => onChange({ ...part, path })}
          />
          <RangeField label="Radius" value={part.radius ?? 0.05} min={0.005} max={0.5} step={0.005} digits={3} onChange={(radius) => onChange({ ...part, radius })} />
          <RangeField label="End Taper Ratio" value={part.taper ?? 1} min={0.05} max={2} step={0.05} onChange={(taper) => onChange({ ...part, taper })} />
        </div>
      );
    case 'mesh':
      return (
        <JsonField<{ positions: number[]; indices?: number[] }>
          label="Mesh: positions and indices"
          hint="Up to 1500 vertices. Triangles counter-clockwise from outside; omit indices for a triangle soup."
          value={part.mesh} validate={checkMesh}
          onCommit={(mesh) => onChange({ ...part, mesh })}
        />
      );
    default:
      return null;
  }
}

/** Twist, bend and noise for any shape. */
export function DeformFields({ part, onChange }: PartFieldGroupProps) {
  const deform = part.deform;
  const setDeform = (patch: Partial<PartDeform>) => {
    const next: PartDeform = { ...deform, ...patch };
    const active = (next.twist ?? 0) !== 0 || (next.bend ?? 0) !== 0 || (next.noise ?? 0) > 0;
    onChange({ ...part, deform: active ? next : undefined });
  };

  return (
    <div className="space-y-3 pt-3 border-t border-[#232a38]">
      <span className="block text-[11px] font-semibold text-slate-400">Deform</span>
      <RangeField label="Twist" value={deform?.twist ?? 0} min={-6.28} max={6.28} step={0.05} onChange={(twist) => setDeform({ twist })} />
      <RangeField label="Bend" value={deform?.bend ?? 0} min={-3.1} max={3.1} step={0.05} onChange={(bend) => setDeform({ bend })} />
      <RangeField label="Noise" value={deform?.noise ?? 0} min={0} max={0.5} step={0.01} onChange={(noise) => setDeform({ noise })} />
      {(deform?.noise ?? 0) > 0 && (
        <label className="flex items-center justify-between gap-2 text-[11px] text-slate-400">
          <span>Noise Seed</span>
          <input
            type="number" min={0} max={9999} step={1} value={deform?.seed ?? 0}
            onChange={(e) => {
              const seed = Number.parseInt(e.target.value, 10);
              if (Number.isFinite(seed)) setDeform({ seed: Math.min(9999, Math.max(0, seed)) });
            }}
            className="w-24 px-2 py-1 text-xs bg-[#0e1219] border border-[#283040] rounded-md text-slate-100 font-mono-tabular"
          />
        </label>
      )}
    </div>
  );
}
