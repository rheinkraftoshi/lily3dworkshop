export type McpToolCategory = 'scene' | 'objects' | 'parts' | 'animation' | 'landscape';

export interface McpToolDoc {
  name: string;
  category: McpToolCategory;
  summary: string;
  params: string;
  example: Record<string, unknown>;
}

export const MCP_TOOL_CATEGORIES: Array<{ id: 'all' | McpToolCategory; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'scene', label: 'Scene' },
  { id: 'landscape', label: 'Landscape' },
  { id: 'objects', label: 'Objects' },
  { id: 'parts', label: 'Parts' },
  { id: 'animation', label: 'Animate' },
];

export const MCP_TOOL_CATALOG: McpToolDoc[] = [
  { name: 'list_presets', category: 'scene', summary: 'List all People, Animals, Nature, Landscape, and Scene-Setting presets.', params: 'category?', example: { category: 'people' } },
  { name: 'load_starter_scene', category: 'scene', summary: 'Create and open a starter template scene.', params: 'template, name?', example: { template: 'wildlife-meadow', name: 'Sakura Park' } },
  { name: 'configure_scene_setting', category: 'scene', summary: 'Set lighting mood, grid, background hex, and camera angle.', params: 'lightingPreset?, showGrid?, background?, cameraPreset?', example: { lightingPreset: 'warm-daylight', cameraPreset: 'isometric' } },
  { name: 'list_projects', category: 'scene', summary: 'List all workshop projects and scene counts.', params: '(none)', example: {} },
  { name: 'create_project', category: 'scene', summary: 'Create and switch to a new workshop project.', params: 'name, owner?', example: { name: 'Anime Diorama' } },
  { name: 'create_scene', category: 'scene', summary: 'Create a new scene inside the active project.', params: 'name', example: { name: 'Cherry Blossom Yard' } },
  { name: 'get_scene', category: 'scene', summary: 'Read full scene JSON hierarchy, lighting, camera, and objects.', params: '(none)', example: {} },
  { name: 'export_scene', category: 'scene', summary: 'Export active scene data in structured JSON.', params: 'format?', example: { format: 'json' } },
  { name: 'start_preview', category: 'scene', summary: 'Create a shareable interactive or read-only preview link.', params: 'mode?', example: { mode: 'interactive' } },
  { name: 'get_preview_url', category: 'scene', summary: 'Return a preview URL for viewing the active scene.', params: 'mode?', example: { mode: 'readonly' } },
  { name: 'clear_scene', category: 'scene', summary: 'Remove all objects from the active scene safely.', params: 'confirm', example: { confirm: true } },

  { name: 'add_object', category: 'objects', summary: 'Spawn lily, anime-hero, anime-chibi, house-cat, sakura-tree, or any preset.', params: 'kind, name?, position?, scale?, color?', example: { kind: 'lily', name: 'Lily', position: [0, 0, 0] } },
  { name: 'update_object', category: 'objects', summary: 'Move, rotate, scale, rename, or toggle visibility of an object.', params: 'objectId, name?, visible?, position?, rotation?, scale?', example: { objectId: 'obj_123', position: [1.5, 0, 0.5] } },
  { name: 'duplicate_object', category: 'objects', summary: 'Clone an existing scene object including parts and animations.', params: 'objectId, name?, position?', example: { objectId: 'obj_123', name: 'Cat Clone' } },
  { name: 'remove_object', category: 'objects', summary: 'Delete an object from the active scene by ID.', params: 'objectId', example: { objectId: 'obj_123' } },
  { name: 'update_material', category: 'objects', summary: 'Adjust whole-object color, roughness, metalness, opacity, or preset.', params: 'objectId, preset?, color?, roughness?, metalness?, opacity?', example: { objectId: 'obj_123', color: '#f472b6' } },
  { name: 'configure_lighting', category: 'objects', summary: 'Tune lighting preset, key/fill intensities, and exposure.', params: 'preset?, keyIntensity?, fillIntensity?, exposure?', example: { preset: 'night-rim', exposure: 1.2 } },
  { name: 'configure_camera', category: 'objects', summary: 'Set exact camera position, look-at target, and FOV.', params: 'position?, target?, fov?', example: { position: [3.2, 2.2, 4.5], target: [0, 1, 0], fov: 42 } },

  { name: 'list_object_parts', category: 'parts', summary: 'Inspect named parts (eyeL, earL, hairTop, clothes, tail, trunk, canopy).', params: 'objectId', example: { objectId: 'obj_123' } },
  { name: 'customize_object_parts', category: 'parts', summary: 'Edit eyes, ears, clothes, cats, trees, or add/remove parts on any object. Patches and new parts accept the same parametric shapes and deform options as build_custom_asset.', params: 'objectId, partPatches?, addParts?, removePartNames?', example: { objectId: 'obj_123', partPatches: [{ name: 'eyeL', color: '#ec4899' }, { name: 'clothes', color: '#6366f1' }] } },
  {
    name: 'build_custom_asset',
    category: 'parts',
    summary: 'Design & save a multi-part blueprint (with parent joints & optional motion). Beyond primitives, a part can be a lathe (revolved [radius, y] profile), extrude (2D outline + depth), tube (spline path + radius, taper = end ratio) or mesh (raw triangles), and any part can add deform { twist, bend, noise, seed } for organic shapes. Tube paths and mesh vertices are relative to the part position.',
    params: 'name, category, parts[], defaultAnimation?, spawnInScene?',
    example: {
      name: 'Ceramic Vase',
      category: 'custom',
      parts: [
        { name: 'body', shape: 'lathe', profile: [[0.01, 0], [0.32, 0.02], [0.5, 0.35], [0.3, 0.75], [0.16, 0.95], [0.24, 1.05]], position: [0, 0.53, 0], color: '#e2e8f0' },
        { name: 'handle', shape: 'tube', path: [[0.4, 0.8, 0], [0.7, 0.9, 0], [0.7, 0.5, 0], [0.45, 0.35, 0]], radius: 0.05, taper: 0.7, position: [0, 0, 0], color: '#cbd5e1' },
        { name: 'rock', shape: 'dodecahedron', deform: { noise: 0.15, seed: 7 }, position: [1.2, 0.3, 0], scale: [0.6, 0.5, 0.6], color: '#78716c' },
      ],
    },
  },
  { name: 'update_custom_asset', category: 'parts', summary: 'Modify parts, metadata, or defaultAnimation of a saved library asset.', params: 'assetId, name?, category?, parts[]?, defaultAnimation?', example: { assetId: 'asset_123', name: 'Updated Mascot' } },
  { name: 'list_custom_assets', category: 'parts', summary: 'List all saved custom multi-part blueprints in the shared library.', params: 'category?', example: { category: 'people' } },
  { name: 'get_custom_asset', category: 'parts', summary: 'Read full JSON blueprint (parts, parenting, transforms) by assetId.', params: 'assetId', example: { assetId: 'asset_123' } },
  { name: 'spawn_custom_asset', category: 'parts', summary: 'Place an instance of a saved custom library blueprint into the scene.', params: 'assetId, name?, position?, scale?', example: { assetId: 'asset_123', position: [1, 0, 1] } },
  { name: 'delete_custom_asset', category: 'parts', summary: 'Delete a custom asset blueprint from the shared library.', params: 'assetId', example: { assetId: 'asset_123' } },
  { name: 'import_asset', category: 'parts', summary: 'Import a real 3D model (.glb, .vrm or self-contained .gltf, max 35 MB) from an https URL or small base64 payload and place it in the scene. Compressed (Draco/meshopt/KTX2) files and files with external buffers or textures are rejected. Models are normalized to about 2 units tall and held in server memory.', params: 'url | base64, name?, spawnInScene?, position?, rotation?, scale?', example: { url: 'https://example.com/models/fox.glb', name: 'Fox', position: [2, 0, 0] } },
  { name: 'list_imported_assets', category: 'parts', summary: 'List the 3D models imported on the server with import_asset.', params: '(none)', example: {} },

  { name: 'generate_landscape', category: 'landscape', summary: 'Generate a complete AI biome (Forest, Desert, Water, Seasons) with terrain, lighting & auto-synthesized props.', params: 'biome, season?, density?, hasWater?, clearExisting?, radius?', example: { biome: 'desert', hasWater: true, density: 'medium' } },
  { name: 'scatter_environment_objects', category: 'landscape', summary: 'Scatter organic nature props (trees, boulders, shrubs) collision-free across the active scene.', params: 'biome?, density?, radius?', example: { biome: 'forest', density: 'sparse', radius: 8 } },

  { name: 'set_object_animation', category: 'animation', summary: 'Apply anime-idle, chibi-hop, wave-hi, blink-talk, tail-wag, walk-cycle, or keyframes.', params: 'objectId, preset, duration?, loop?, speed?, keyframes[]?', example: { objectId: 'obj_123', preset: 'chibi-hop', duration: 1.6, loop: 'repeat' } },
  { name: 'create_joint_keyframe_animation', category: 'animation', summary: 'Create custom joint manipulation keyframes for avatar limbs, head, and anime hair/tails.', params: 'objectId, duration, keyframes[]', example: { objectId: 'obj_123', duration: 2.0, keyframes: [{ time: 0.5, targetPart: 'armR', property: 'rotation', value: [0, 0, 1.5] }] } },
  { name: 'bake_preset_to_keyframes', category: 'animation', summary: 'Convert an object motion preset into editable per-joint keyframes.', params: 'objectId, preset?, duration?', example: { objectId: 'obj_123', preset: 'blink-talk' } },
  { name: 'play_scene_animation', category: 'animation', summary: 'Play, pause, seek, or rewind the live scene animation timeline.', params: 'playing?, time?, reset?', example: { playing: true } },
];
