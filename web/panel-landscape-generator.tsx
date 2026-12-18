import { useState } from 'react';
import { Mountain, Trees, Waves, Sparkles, SunMedium, Compass } from 'lucide-react';
import { CustomAssetDefinition, SceneSpec } from '../shared-contracts/scene-types';
import { BiomeSeason, BiomeType } from '../scene-engine/landscape-biome-configs';
import { generateLandscapeScene, LandscapeGenerationResult } from '../scene-engine/landscape-scatterer';

interface PanelLandscapeGeneratorProps {
  activeScene: SceneSpec;
  customAssets: CustomAssetDefinition[];
  onApplyLandscape: (result: LandscapeGenerationResult) => void;
  onNotice: (msg: string) => void;
}

const BIOME_OPTIONS: Array<{ id: BiomeType; label: string; icon: typeof Trees }> = [
  { id: 'forest', label: 'Forest', icon: Trees },
  { id: 'desert', label: 'Desert', icon: SunMedium },
  { id: 'water', label: 'Water', icon: Waves },
  { id: 'seasonal', label: 'Seasonal', icon: Mountain },
];

const SEASONS: Array<{ id: BiomeSeason; label: string }> = [
  { id: 'spring', label: 'Spring' },
  { id: 'summer', label: 'Summer' },
  { id: 'autumn', label: 'Autumn' },
  { id: 'winter', label: 'Winter' },
];

export function PanelLandscapeGenerator({
  activeScene,
  customAssets,
  onApplyLandscape,
  onNotice,
}: PanelLandscapeGeneratorProps) {
  const [selectedBiome, setSelectedBiome] = useState<BiomeType>('forest');
  const [selectedSeason, setSelectedSeason] = useState<BiomeSeason>('spring');
  const [density, setDensity] = useState<'sparse' | 'medium' | 'dense'>('medium');
  const [hasWater, setHasWater] = useState<boolean>(true);
  const [clearExisting, setClearExisting] = useState<boolean>(false);

  const handleGenerate = () => {
    const result = generateLandscapeScene(activeScene.objects, customAssets, {
      biome: selectedBiome,
      season: selectedSeason,
      density,
      hasWater,
      clearExisting,
      radius: 8,
    });
    onApplyLandscape(result);
    onNotice(result.summary);
  };

  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-1.5">
          <Compass className="w-4 h-4 text-amber-400" />
          <span>AI Landscape Generator</span>
        </h3>
        <p className="text-xs text-slate-400">
          Procedurally create biomes with terrain, lighting, water, and missing nature props.
        </p>
      </div>

      <section className="space-y-2">
        <label className="text-xs font-semibold text-slate-300">Select Biome</label>
        <div className="grid grid-cols-2 gap-2">
          {BIOME_OPTIONS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSelectedBiome(id)}
              className={`flex items-center gap-2 p-2.5 rounded-lg border text-xs font-medium transition-colors ${
                selectedBiome === id
                  ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                  : 'bg-[#12161f] border-[#252c3c] text-slate-300 hover:bg-[#1a2130]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0 text-amber-400" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </section>

      {selectedBiome === 'seasonal' && (
        <section className="space-y-2">
          <label className="text-xs font-semibold text-slate-300">Season Variant</label>
          <div className="grid grid-cols-4 gap-1.5">
            {SEASONS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedSeason(id)}
                className={`py-1.5 px-2 rounded text-xs font-medium transition-colors ${
                  selectedSeason === id
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'bg-[#12161f] text-slate-300 hover:bg-[#1a2130] border border-[#252c3c]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-2">
        <label className="text-xs font-semibold text-slate-300">Foliage & Prop Density</label>
        <div className="grid grid-cols-3 gap-2">
          {(['sparse', 'medium', 'dense'] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDensity(d)}
              className={`py-1.5 px-2 text-xs font-medium rounded capitalize border transition-colors ${
                density === d
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                  : 'bg-[#12161f] text-slate-400 border-[#252c3c] hover:bg-[#181f2c]'
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-2 pt-2 border-t border-[#232a38]">
        <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300">
          <input
            type="checkbox"
            checked={hasWater}
            onChange={(e) => setHasWater(e.target.checked)}
            className="rounded border-[#252c3c] accent-amber-500"
          />
          <span>Include Water Basin / Oasis Pond</span>
        </label>
        <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300">
          <input
            type="checkbox"
            checked={clearExisting}
            onChange={(e) => setClearExisting(e.target.checked)}
            className="rounded border-[#252c3c] accent-amber-500"
          />
          <span>Replace existing scene objects</span>
        </label>
      </section>

      <div className="pt-2">
        <button
          type="button"
          onClick={handleGenerate}
          className="w-full min-h-[42px] flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors shadow-sm"
        >
          <Sparkles className="w-4 h-4" />
          <span>Generate {selectedBiome.toUpperCase()} Biome</span>
        </button>
      </div>
    </div>
  );
}
