import * as THREE from 'three';

function stdMat(color: number, roughness: number, metalness = 0.03): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function meshAt(geo: THREE.BufferGeometry, mat: THREE.Material, pos: [number, number, number], tint = false): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos);
  if (tint) m.userData.tintTarget = true;
  return m;
}

function mirrorX(mesh: THREE.Mesh, x: number, rotZ?: number): [THREE.Mesh, THREE.Mesh] {
  mesh.position.x = -x;
  const right = mesh.clone();
  right.position.x = x;
  if (rotZ !== undefined) {
    mesh.rotation.z = rotZ;
    right.rotation.z = -rotZ;
  }
  if (mesh.userData.tintTarget) right.userData.tintTarget = true;
  return [mesh, right];
}

const QUAD_LEG_NAMES = ['legFL', 'legFR', 'legBL', 'legBR'];

function addQuadLegs(group: THREE.Group, x: number, z: number, height: number, rTop: number, rBot: number, mat: THREE.Material, tint = false): void {
  [[-x, z], [x, z], [-x, -z], [x, -z]].forEach(([lx, lz], i) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, height, 10), mat);
    leg.name = QUAD_LEG_NAMES[i];
    leg.position.set(lx, height / 2, lz);
    if (tint) leg.userData.tintTarget = true;
    group.add(leg);
  });
}

export function createExplorerFigureAssembly(mat: THREE.MeshPhysicalMaterial): THREE.Group {
  const group = new THREE.Group();
  const skinMat = stdMat(0xe2b492, 0.72);
  const pantsMat = stdMat(0x2f3b4c, 0.85);
  const bootMat = stdMat(0x4a3123, 0.82);
  const packMat = stdMat(0x8c5a32, 0.78);

  const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.14, 0.24), bootMat);
  const bootR = bootL.clone();
  bootL.position.set(-0.12, 0.07, 0.03);
  bootR.position.set(0.12, 0.07, 0.03);

  const [legL, legR] = mirrorX(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.62, 12), pantsMat), 0.12);
  legL.name = 'legL';
  legR.name = 'legR';
  legL.position.y = 0.44;
  legR.position.y = 0.44;

  const jacket = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.18, 0.56, 16), mat);
  jacket.name = 'torso';
  jacket.position.set(0, 1.02, 0);
  jacket.userData.tintTarget = true;

  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.4, 0.18), packMat);
  pack.name = 'pack';
  pack.position.set(0, 1.04, -0.22);

  const armBase = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.38, 6, 10), mat);
  armBase.position.y = 1.0;
  armBase.userData.tintTarget = true;
  const [armL, armR] = mirrorX(armBase, 0.27, 0.14);
  armL.name = 'armL';
  armR.name = 'armR';

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 16), skinMat);
  head.name = 'head';
  head.position.set(0, 1.48, 0);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.1, 16), packMat);
  cap.position.set(0, 0.11, 0.02);
  head.add(cap);

  group.add(bootL, bootR, legL, legR, jacket, pack, armL, armR, head);
  return group;
}

export function createVillagerFigureAssembly(mat: THREE.MeshPhysicalMaterial): THREE.Group {
  const group = new THREE.Group();
  const skinMat = stdMat(0xdca886, 0.72);
  const bootMat = stdMat(0x3f2a1d, 0.85);
  const beltMat = stdMat(0x523420, 0.7);
  const hatMat = stdMat(0x6d5239, 0.82);

  const boots = meshAt(new THREE.CylinderGeometry(0.18, 0.2, 0.14, 14), bootMat, [0, 0.07, 0]);
  const robe = meshAt(new THREE.CylinderGeometry(0.16, 0.27, 0.74, 16), mat, [0, 0.51, 0], true);
  robe.name = 'legL';
  const torso = meshAt(new THREE.CylinderGeometry(0.18, 0.16, 0.42, 16), mat, [0, 1.08, 0], true);
  torso.name = 'torso';
  const belt = meshAt(new THREE.CylinderGeometry(0.185, 0.185, 0.07, 16), beltMat, [0, 0.89, 0]);
  const satchel = meshAt(new THREE.BoxGeometry(0.16, 0.2, 0.12), beltMat, [0.22, 0.82, 0.06]);
  const [armL, armR] = mirrorX(meshAt(new THREE.CapsuleGeometry(0.05, 0.34, 6, 10), mat, [-0.24, 1.04, 0.03], true), 0.24, 0.18);
  armL.name = 'armL';
  armR.name = 'armR';
  const head = meshAt(new THREE.SphereGeometry(0.155, 18, 16), skinMat, [0, 1.46, 0]);
  head.name = 'head';
  const brim = meshAt(new THREE.CylinderGeometry(0.27, 0.28, 0.04, 18), hatMat, [0, 0.1, 0]);
  const crown = meshAt(new THREE.ConeGeometry(0.15, 0.22, 16), hatMat, [0, 0.21, 0]);
  head.add(brim, crown);
  group.add(boots, robe, torso, belt, satchel, armL, armR, head);
  return group;
}

export function createWoodlandDeerAssembly(mat: THREE.MeshPhysicalMaterial): THREE.Group {
  const group = new THREE.Group();
  const bellyMat = stdMat(0xe7d6c1, 0.82);
  const antlerMat = stdMat(0x523f2e, 0.8);

  addQuadLegs(group, 0.16, 0.34, 0.62, 0.045, 0.032, mat, true);

  const body = meshAt(new THREE.CapsuleGeometry(0.24, 0.56, 8, 14), mat, [0, 0.72, 0], true);
  body.name = 'torso';
  body.rotation.x = Math.PI / 2;

  const neck = meshAt(new THREE.CylinderGeometry(0.095, 0.13, 0.44, 12), mat, [0, 1.0, 0.38], true);
  neck.rotation.x = 0.42;

  const head = meshAt(new THREE.ConeGeometry(0.12, 0.34, 12), mat, [0, 1.18, 0.56], true);
  head.name = 'head';
  head.rotation.x = Math.PI / 2 + 0.15;

  const antlerBase = meshAt(new THREE.CylinderGeometry(0.02, 0.028, 0.36, 8), antlerMat, [-0.1, 1.4, 0.48]);
  antlerBase.rotation.x = -0.2;
  const [antlerL, antlerR] = mirrorX(antlerBase, 0.1, 0.35);

  const tail = meshAt(new THREE.SphereGeometry(0.075, 10, 10), bellyMat, [0, 0.78, -0.48]);
  tail.name = 'tail';

  group.add(body, neck, head, antlerL, antlerR, tail);
  return group;
}

export function createRedFoxAssembly(mat: THREE.MeshPhysicalMaterial): THREE.Group {
  const group = new THREE.Group();
  const creamMat = stdMat(0xf5efe6, 0.8);
  const pawMat = stdMat(0x272422, 0.85);

  addQuadLegs(group, 0.1, 0.22, 0.34, 0.036, 0.028, pawMat);

  const body = meshAt(new THREE.CapsuleGeometry(0.15, 0.4, 8, 12), mat, [0, 0.38, 0], true);
  body.name = 'torso';
  body.rotation.x = Math.PI / 2;

  const chest = meshAt(new THREE.SphereGeometry(0.145, 12, 12), creamMat, [0, 0.4, 0.22]);

  const head = meshAt(new THREE.SphereGeometry(0.13, 14, 12), mat, [0, 0.54, 0.34], true);
  head.name = 'head';

  const snout = meshAt(new THREE.ConeGeometry(0.07, 0.18, 10), creamMat, [0, -0.03, 0.14]);
  snout.rotation.x = Math.PI / 2;
  const [earL, earR] = mirrorX(meshAt(new THREE.ConeGeometry(0.045, 0.12, 8), pawMat, [-0.08, 0.14, -0.03]), 0.08);
  head.add(snout, earL, earR);

  const tail = meshAt(new THREE.ConeGeometry(0.11, 0.44, 12), mat, [0, 0.42, -0.4], true);
  tail.name = 'tail';
  tail.rotation.x = -Math.PI / 3;

  group.add(body, chest, head, tail);
  return group;
}

export function createSongbirdAssembly(mat: THREE.MeshPhysicalMaterial): THREE.Group {
  const group = new THREE.Group();
  const beakMat = stdMat(0xe59f35, 0.45, 0.1);
  const legMat = stdMat(0x52453b, 0.75);

  const [legL, legR] = mirrorX(meshAt(new THREE.CylinderGeometry(0.015, 0.015, 0.16, 8), legMat, [0, 0.08, 0]), 0.055);
  legL.name = 'legL';
  legR.name = 'legR';

  const body = meshAt(new THREE.SphereGeometry(0.16, 16, 14), mat, [0, 0.24, 0], true);
  body.name = 'torso';
  body.scale.set(0.95, 0.88, 1.3);

  const wingBase = meshAt(new THREE.SphereGeometry(0.11, 12, 10), mat, [-0.14, 0.25, -0.02], true);
  wingBase.scale.set(0.35, 0.75, 1.35);
  const [wingL, wingR] = mirrorX(wingBase, 0.14);
  wingL.name = 'wingL';
  wingR.name = 'wingR';

  const tail = meshAt(new THREE.BoxGeometry(0.12, 0.03, 0.24), mat, [0, 0.26, -0.24], true);
  tail.name = 'tail';
  tail.rotation.x = 0.28;

  const head = meshAt(new THREE.SphereGeometry(0.11, 14, 12), mat, [0, 0.37, 0.16], true);
  head.name = 'head';

  const beak = meshAt(new THREE.ConeGeometry(0.035, 0.11, 10), beakMat, [0, -0.01, 0.14]);
  beak.rotation.x = Math.PI / 2;
  head.add(beak);

  group.add(legL, legR, body, wingL, wingR, tail, head);
  return group;
}
