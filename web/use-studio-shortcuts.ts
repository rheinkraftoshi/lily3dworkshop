import { useEffect } from 'react';
import { SceneSpec, TransformMode } from '../shared-contracts/scene-types';

interface UseStudioShortcutsParams {
  leftDrawerOpen: boolean;
  rightDrawerOpen: boolean;
  readOnlyMode: boolean;
  selectedObjectId: string | null;
  setTransformMode: (mode: TransformMode) => void;
  setLeftDrawerOpen: (open: boolean) => void;
  setRightDrawerOpen: (open: boolean) => void;
  setSelectedObjectId: (id: string | null) => void;
  updateActiveScene: (updater: (scene: SceneSpec) => SceneSpec) => void;
}

export function useStudioShortcuts({
  leftDrawerOpen,
  rightDrawerOpen,
  readOnlyMode,
  selectedObjectId,
  setTransformMode,
  setLeftDrawerOpen,
  setRightDrawerOpen,
  setSelectedObjectId,
  updateActiveScene,
}: UseStudioShortcutsParams): void {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'g') setTransformMode('translate');
      else if (e.key === 'r') setTransformMode('rotate');
      else if (e.key === 's') setTransformMode('scale');
      else if (e.key === 'h') {
        const anyOpen = leftDrawerOpen || rightDrawerOpen;
        setLeftDrawerOpen(!anyOpen);
        setRightDrawerOpen(!anyOpen);
      } else if (e.key === 'Escape') {
        setSelectedObjectId(null);
        setLeftDrawerOpen(false);
        setRightDrawerOpen(false);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedObjectId && !readOnlyMode) {
        updateActiveScene((s) => ({ ...s, objects: s.objects.filter((o) => o.id !== selectedObjectId) }));
        setSelectedObjectId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    leftDrawerOpen,
    rightDrawerOpen,
    readOnlyMode,
    selectedObjectId,
    setLeftDrawerOpen,
    setRightDrawerOpen,
    setSelectedObjectId,
    setTransformMode,
    updateActiveScene,
  ]);
}
