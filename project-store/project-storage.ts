import {
  CustomAssetDefinition,
  PreviewSession,
  ProjectSpec,
  SceneSpec,
} from '../shared-contracts/scene-types';
import { createDefaultProjects, createDefaultScene } from './default-studio-scene';

const STORAGE_KEY = 'lily3dworkshop_projects_v1';
const ACTIVE_PROJECT_KEY = 'lily3dworkshop_active_project_v1';
const CUSTOM_ASSETS_KEY = 'lily3dworkshop_custom_assets_v1';

export function loadCustomAssetsFromStorage(): CustomAssetDefinition[] {
  try {
    const raw = window.localStorage.getItem(CUSTOM_ASSETS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CustomAssetDefinition[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomAssetsToStorage(customAssets: CustomAssetDefinition[]): void {
  try {
    window.localStorage.setItem(CUSTOM_ASSETS_KEY, JSON.stringify(customAssets));
  } catch {
    // Storage quota exceeded or unavailable in private browsing
  }
}

export function loadProjectsFromStorage(): {
  projects: ProjectSpec[];
  activeProjectId: string;
} {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const defaults = createDefaultProjects();
      return { projects: defaults, activeProjectId: defaults[0].id };
    }
    const parsed = JSON.parse(raw) as ProjectSpec[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const defaults = createDefaultProjects();
      return { projects: defaults, activeProjectId: defaults[0].id };
    }
    const storedActiveId = window.localStorage.getItem(ACTIVE_PROJECT_KEY);
    const activeProject = parsed.find((p) => p.id === storedActiveId) ?? parsed[0];
    return { projects: parsed, activeProjectId: activeProject.id };
  } catch {
    const defaults = createDefaultProjects();
    return { projects: defaults, activeProjectId: defaults[0].id };
  }
}

export function saveProjectsToStorage(projects: ProjectSpec[], activeProjectId: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    window.localStorage.setItem(ACTIVE_PROJECT_KEY, activeProjectId);
  } catch {
    // Storage quota exceeded or unavailable in private browsing
  }
}

export function createNewProject(name: string, owner = 'Studio Workspace'): ProjectSpec {
  const sceneId = `scene_${Date.now().toString(36)}`;
  const scene = createDefaultScene(sceneId, 'Initial Scene');
  return {
    id: `proj_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    name: name.trim() || 'Untitled Project',
    owner,
    updatedAt: new Date().toISOString(),
    activeSceneId: scene.id,
    scenes: [scene],
  };
}

export function buildPreviewSession(
  projectId: string,
  scene: SceneSpec,
  mode: 'interactive' | 'readonly'
): PreviewSession {
  const id = `prev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
  const payload = btoa(unescape(encodeURIComponent(JSON.stringify(scene))));
  const baseUrl = window.location.origin + window.location.pathname;
  const url = `${baseUrl}?preview=${mode}&session=${id}#scene=${payload}`;
  return { id, projectId, sceneId: scene.id, mode, expiresAt, url };
}

export function readPreviewFromUrl(): {
  mode: 'interactive' | 'readonly' | null;
  scene: SceneSpec | null;
} {
  try {
    const params = new URLSearchParams(window.location.search);
    const previewMode = params.get('preview');
    if (previewMode !== 'interactive' && previewMode !== 'readonly') {
      return { mode: null, scene: null };
    }
    const hash = window.location.hash;
    if (!hash.startsWith('#scene=')) {
      return { mode: previewMode, scene: null };
    }
    const encoded = hash.slice('#scene='.length);
    const decoded = decodeURIComponent(escape(atob(encoded)));
    const scene = JSON.parse(decoded) as SceneSpec;
    return { mode: previewMode, scene };
  } catch {
    return { mode: null, scene: null };
  }
}
