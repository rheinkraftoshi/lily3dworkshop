import { MutableRefObject } from 'react';
import { exportGroupToGltf, downloadBytes } from '../asset-io/gltf-exchange';
import { patchVrmColors } from '../asset-io/vrm-patch';
import { ImportedModelBundle } from '../scene-engine/animation-presets';
import { collectVrmColorChanges } from '../scene-engine/vrm-materials';
import { ViewportController } from '../scene-engine/viewport-controller';
import { SceneObjectSpec } from '../shared-contracts/scene-types';

interface UseStudioExportsProps {
  viewportRef: MutableRefObject<ViewportController | null>;
  sceneName: string;
  selectedObject: SceneObjectSpec | null;
  importedModelsRef: MutableRefObject<Map<string, ImportedModelBundle>>;
  importedSourcesRef: MutableRefObject<Map<string, ArrayBuffer>>;
  showNotice: (msg: string) => void;
}

export function useStudioExports({
  viewportRef,
  sceneName,
  selectedObject,
  importedModelsRef,
  importedSourcesRef,
  showNotice,
}: UseStudioExportsProps) {
  const handleExportGltf = async (binary: boolean) => {
    const group = viewportRef.current?.objectsGroup;
    if (!group) return;
    const slug = sceneName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'scene';
    const clips = viewportRef.current?.getExportAnimations() ?? [];
    await exportGroupToGltf(group, slug, binary, clips);
    showNotice(`Exported ${slug}.${binary ? 'glb' : 'gltf'}${clips.length ? ` (${clips.length} clips)` : ''}`);
  };

  // Exports the selected imported VRM: its original file with the current material colors written
  // in. Only imported VRM models can be exported this way; objects built from parts have no
  // skeleton, so they cannot become a valid VRM.
  const handleExportVrm = async () => {
    const assetId = selectedObject?.importedAssetId;
    const vrm = assetId ? importedModelsRef.current.get(assetId)?.vrm : undefined;
    const source = assetId ? importedSourcesRef.current.get(assetId) : undefined;
    if (!selectedObject || selectedObject.kind !== 'imported-glb' || !vrm || !source) {
      showNotice('Select an imported VRM model to export it as .vrm. Other objects can use Export GLB.');
      return;
    }
    try {
      const result = patchVrmColors(new Uint8Array(source), collectVrmColorChanges(vrm));
      const slug = selectedObject.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'avatar';
      downloadBytes(result.bytes, `${slug}.vrm`, 'model/gltf-binary');
      const recolored = result.patchedMaterials.length;
      const skipped = result.skippedMaterials.length;
      showNotice(
        `Exported ${slug}.vrm (VRM ${result.vrmVersion === '1' ? '1.0' : '0.x'}, ${recolored} recolored${skipped ? `, ${skipped} not found` : ''})`
      );
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'VRM export failed.');
    }
  };

  return { handleExportGltf, handleExportVrm };
}
