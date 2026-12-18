import * as THREE from 'three';

function tagPrimary(mesh: THREE.Mesh): THREE.Mesh {
  mesh.userData.tintTarget = true;
  return mesh;
}

export function createStoneArchAssembly(stoneMat: THREE.MeshPhysicalMaterial): THREE.Group {
  const group = new THREE.Group();
  const trimStone = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.78, metalness: 0.08 });

  for (const side of [-1.05, 1.05]) {
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.56), trimStone);
    plinth.position.set(side, 0.12, 0);

    const pillar = tagPrimary(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 1.75, 12), stoneMat));
    pillar.position.set(side, 1.11, 0);

    const capital = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.2, 0.52), trimStone);
    capital.position.set(side, 2.08, 0);

    group.add(plinth, pillar, capital);
  }

  for (let i = 0; i < 5; i++) {
    const angle = Math.PI * (0.15 + (i / 4) * 0.7);
    const x = Math.cos(angle) * 1.05;
    const y = 2.18 + Math.sin(angle) * 0.95;
    const isKeystone = i === 2;
    const block = isKeystone
      ? new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.52), trimStone)
      : tagPrimary(new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.34, 0.46), stoneMat));
    block.position.set(x, y, 0);
    block.rotation.z = angle - Math.PI / 2;
    group.add(block);
  }

  return group;
}

export function createTimberBenchAssembly(woodMat: THREE.MeshPhysicalMaterial): THREE.Group {
  const group = new THREE.Group();
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.85 });

  for (const x of [-0.72, 0.72]) {
    const frontLeg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.08), ironMat);
    frontLeg.position.set(x, 0.23, 0.24);
    const backLeg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.86, 0.08), ironMat);
    backLeg.position.set(x, 0.43, -0.24);
    const armRest = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.56), ironMat);
    armRest.position.set(x, 0.62, 0);
    group.add(frontLeg, backLeg, armRest);
  }

  const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.44, 8), ironMat);
  brace.rotation.z = Math.PI / 2;
  brace.position.set(0, 0.2, 0);
  group.add(brace);

  for (const z of [-0.14, 0, 0.14]) {
    const slat = tagPrimary(new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.06, 0.12), woodMat));
    slat.position.set(0, 0.46, z);
    group.add(slat);
  }

  for (const y of [0.64, 0.8]) {
    const backSlat = tagPrimary(new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.11, 0.05), woodMat));
    backSlat.position.set(0, y, -0.25);
    backSlat.rotation.x = -0.1;
    group.add(backSlat);
  }

  return group;
}

export function createLanternPostAssembly(metalMat: THREE.MeshPhysicalMaterial): THREE.Group {
  const group = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a656, roughness: 0.25, metalness: 0.9 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xfff3c4,
    emissive: 0xffb74d,
    emissiveIntensity: 1.6,
    roughness: 0.18,
  });

  const base = tagPrimary(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.34, 12), metalMat));
  base.position.y = 0.17;

  const pole = tagPrimary(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 2.3, 12), metalMat));
  pole.position.y = 1.48;

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.025, 10, 20), brassMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 2.58;

  const arm = tagPrimary(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.06), metalMat));
  arm.position.set(0.26, 2.66, 0);

  const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.32, 6), glowMat);
  housing.position.set(0.48, 2.45, 0);

  const cap = tagPrimary(new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 6), metalMat));
  cap.position.set(0.48, 2.69, 0);

  group.add(base, pole, collar, arm, housing, cap);
  return group;
}

export function createWoodenCrateAssembly(woodMat: THREE.MeshPhysicalMaterial): THREE.Group {
  const group = new THREE.Group();
  const trimWood = new THREE.MeshStandardMaterial({ color: 0x7c502b, roughness: 0.85, metalness: 0.03 });

  const core = tagPrimary(new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.86, 0.86), woodMat));
  group.add(core);

  const offsets = [-0.44, 0.44];
  for (const x of offsets) {
    for (const z of offsets) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.98, 0.1), trimWood);
      post.position.set(x, 0, z);
      group.add(post);
    }
  }

  for (const y of [-0.44, 0.44]) {
    const railX1 = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.1, 0.1), trimWood);
    railX1.position.set(0, y, 0.44);
    const railX2 = railX1.clone();
    railX2.position.set(0, y, -0.44);
    const railZ1 = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.98), trimWood);
    railZ1.position.set(0.44, y, 0);
    const railZ2 = railZ1.clone();
    railZ2.position.set(-0.44, y, 0);
    group.add(railX1, railX2, railZ1, railZ2);
  }

  return group;
}
