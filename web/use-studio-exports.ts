import { MutableRefObject } from 'react';
import { exportAssetAsVrm, exportGroupToGltf } from '../asset-io/gltf-exchange';
import { ViewportController } from '../scene-engine/viewport-controller';

interface UseStudioExportsProps {
  viewportRef: MutableRefObject<ViewportController | null>;
  sceneName: string;
  selectedObjectId: string | null;
  showNotice: (msg: string) => void;
}

export function useStudioExports({
  viewportRef,
  sceneName,
  selectedObjectId,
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

  const handleExportVrm = async () => {
    const selectedInfo = viewportRef.current?.getSelectedAssetExportInfo(selectedObjectId);
    const group = selectedInfo?.group ?? viewportRef.current?.objectsGroup;
    if (!group) return;
    const name = selectedInfo?.name ?? sceneName ?? 'avatar-asset';
    const isHumanoid = selectedInfo?.isHumanoid ?? true;
    const clips = viewportRef.current?.getExportAnimations() ?? [];
    await exportAssetAsVrm(group, name, clips, isHumanoid);
    showNotice(`Exported ${name}.vrm (${clips.length} clips, ${isHumanoid ? 'Humanoid' : 'Static Prop'})`);
  };

  return { handleExportGltf, handleExportVrm };
}
