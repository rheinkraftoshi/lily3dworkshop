import * as THREE from 'three';

function stdMat(color: number, roughness: number, metalness = 0.04): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

export function createGrassyHillAssembly(mat: THREE.MeshPhysicalMaterial): THREE.Group {
  const group = new THREE.Group();
  const soilMat = stdMat(0x5c4736, 0.92);
  const stoneMat = stdMat(0x787b82, 0.88);

  const soilBase = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.0, 0.32, 20), soilMat);
  soilBase.position.y = 0.16;

  const lowerMound = new THREE.Mesh(new THREE.SphereGeometry(1.65, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat);
  lowerMound.scale.set(1.05, 0.48, 0.92);
  lowerMound.position.y = 0.24;
  lowerMound.userData.tintTarget = true;

  const upperKnoll = new THREE.Mesh(new THREE.SphereGeometry(0.95, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat);
  upperKnoll.scale.set(1.1, 0.56, 0.95);
  upperKnoll.position.set(-0.28, 0.44, -0.18);
  upperKnoll.userData.tintTarget = true;

  const stone1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), stoneMat);
  stone1.position.set(0.92, 0.32, 0.58);
  const stone2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), stoneMat);
  stone2.position.set(1.18, 0.22, 0.32);

  group.add(soilBase, lowerMound, upperKnoll, stone1, stone2);
  return group;
}

export function createBrookPondAssembly(mat: THREE.MeshPhysicalMaterial): THREE.Group {
  const group = new THREE.Group();
  const earthMat = stdMat(0x4b3f35, 0.92);
  const stoneMat = stdMat(0x737982, 0.86);
  const padMat = stdMat(0x3f8449, 0.72);

  const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.82, 0.12, 24), earthMat);
  basin.position.y = 0.06;

  const water = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.42, 0.06, 24), mat);
  water.name = 'water';
  water.position.y = 0.11;
  water.userData.tintTarget = true;

  const rimCount = 7;
  for (let i = 0; i < rimCount; i++) {
    const angle = (i / rimCount) * Math.PI * 2 + 0.3;
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24 + (i % 3) * 0.05, 0), stoneMat);
    rock.scale.set(1.2, 0.7, 0.95);
    rock.position.set(Math.cos(angle) * 1.48, 0.16, Math.sin(angle) * 1.48);
    rock.rotation.y = angle;
    group.add(rock);
  }

  const lilyPad = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.025, 16), padMat);
  lilyPad.name = 'lilyPad';
  lilyPad.position.set(-0.35, 0.15, 0.25);

  group.add(basin, water, lilyPad);
  return group;
}

export function createCampfireHearthAssembly(mat: THREE.MeshPhysicalMaterial): THREE.Group {
  const group = new THREE.Group();
  const stoneMat = stdMat(0x6b7078, 0.9);
  const woodMat = stdMat(0x5b3b24, 0.85);
  const ashMat = stdMat(0x28292d, 0.95);

  const ashBed = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.6, 0.06, 16), ashMat);
  ashBed.position.y = 0.03;
  group.add(ashBed);

  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2;
    const cobble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), stoneMat);
    cobble.scale.set(1.15, 0.72, 0.95);
    cobble.position.set(Math.cos(angle) * 0.56, 0.1, Math.sin(angle) * 0.56);
    cobble.rotation.y = angle;
    group.add(cobble);
  }

  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI;
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.76, 10), woodMat);
    log.rotation.z = Math.PI / 2 - 0.16;
    log.rotation.y = angle;
    log.position.y = 0.14;
    group.add(log);
  }

  const flameMat = mat.clone();
  flameMat.emissive = new THREE.Color('#ff7b1c');
  flameMat.emissiveIntensity = 1.65;
  const flameOuter = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.52, 10), flameMat);
  flameOuter.name = 'flame';
  flameOuter.position.y = 0.36;
  flameOuter.userData.tintTarget = true;

  const coreMat = new THREE.MeshStandardMaterial({ color: 0xffe484, emissive: 0xffc845, emissiveIntensity: 2.2, roughness: 0.25 });
  const flameCore = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.3, 8), coreMat);
  flameCore.name = 'flameCore';
  flameCore.position.y = 0.28;

  group.add(flameOuter, flameCore);
  return group;
}

export function createWoodenFenceAssembly(mat: THREE.MeshPhysicalMaterial): THREE.Group {
  const group = new THREE.Group();
  const capMat = stdMat(0x4b3523, 0.82);

  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.12, 0.16), mat);
  postL.position.set(-0.95, 0.56, 0);
  postL.userData.tintTarget = true;

  const postR = postL.clone();
  postR.position.x = 0.95;
  postR.userData.tintTarget = true;

  const capL = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.12, 4), capMat);
  capL.position.set(-0.95, 1.18, 0);
  capL.rotation.y = Math.PI / 4;
  const capR = capL.clone();
  capR.position.x = 0.95;

  const railTop = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.11, 0.06), mat);
  railTop.position.set(0, 0.9, 0);
  railTop.userData.tintTarget = true;

  const railBottom = railTop.clone();
  railBottom.position.y = 0.42;
  railBottom.userData.tintTarget = true;

  const brace = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.08, 0.045), capMat);
  brace.position.set(0, 0.66, 0.02);
  brace.rotation.z = 0.24;

  group.add(postL, postR, capL, capR, railTop, railBottom, brace);
  return group;
}
