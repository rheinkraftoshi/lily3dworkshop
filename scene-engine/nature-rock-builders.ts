import * as THREE from 'three';

function createBarkMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.92, metalness: 0.02 });
}

function tagPrimary(mesh: THREE.Mesh): THREE.Mesh {
  mesh.userData.tintTarget = true;
  return mesh;
}

export function createOakTreeAssembly(foliageMat: THREE.MeshPhysicalMaterial): THREE.Group {
  const group = new THREE.Group();
  const bark = createBarkMaterial();

  const rootFlare = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 0.35, 10), bark);
  rootFlare.position.y = 0.175;

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.22, 1.4, 10), bark);
  trunk.position.y = 0.95;

  const branchA = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 0.85, 8), bark);
  branchA.position.set(0.3, 1.55, 0.1);
  branchA.rotation.z = -0.65;

  const branchB = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 0.78, 8), bark);
  branchB.position.set(-0.28, 1.5, -0.15);
  branchB.rotation.set(0.25, 0, 0.62);

  const crowns: Array<[number, number, number, number]> = [
    [0, 2.25, 0, 0.82],
    [0.55, 1.95, 0.2, 0.58],
    [-0.52, 1.92, -0.22, 0.56],
    [0.08, 2.05, -0.45, 0.52],
  ];
  const canopy = new THREE.Group();
  canopy.name = 'canopy';
  canopy.position.set(0, 1.4, 0);
  const crownMeshes = crowns.map(([x, y, z, r]) => {
    const m = tagPrimary(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), foliageMat));
    m.position.set(x, y - 1.4, z);
    m.scale.y = 0.82;
    return m;
  });
  canopy.add(...crownMeshes);

  group.add(rootFlare, trunk, branchA, branchB, canopy);
  return group;
}

export function createPineTreeAssembly(foliageMat: THREE.MeshPhysicalMaterial): THREE.Group {
  const group = new THREE.Group();
  const bark = createBarkMaterial();

  const rootCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.24, 10), bark);
  rootCollar.position.y = 0.12;

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 1.85, 10), bark);
  trunk.position.y = 1.04;

  const tiers: Array<[number, number, number]> = [
    [1.05, 0.92, 1.05],
    [1.65, 0.76, 0.95],
    [2.18, 0.58, 0.85],
    [2.65, 0.38, 0.72],
  ];
  const canopy = new THREE.Group();
  canopy.name = 'canopy';
  canopy.position.set(0, 0.9, 0);
  const tierMeshes = tiers.map(([y, r, h]) => {
    const m = tagPrimary(new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), foliageMat));
    m.position.y = y - 0.9;
    return m;
  });
  canopy.add(...tierMeshes);

  group.add(rootCollar, trunk, canopy);
  return group;
}

export function createGrassPatchAssembly(bladeMat: THREE.MeshPhysicalMaterial): THREE.Group {
  const group = new THREE.Group();
  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.38, 0.06, 12),
    new THREE.MeshStandardMaterial({ color: 0x453427, roughness: 0.95, metalness: 0 })
  );
  soil.position.y = 0.03;
  group.add(soil);

  const canopy = new THREE.Group();
  canopy.name = 'canopy';
  canopy.position.y = 0.04;
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2;
    const radius = i % 2 === 0 ? 0.14 : 0.06;
    const height = 0.38 + (i % 3) * 0.11;
    const blade = tagPrimary(new THREE.Mesh(new THREE.ConeGeometry(0.045, height, 4), bladeMat));
    blade.position.set(Math.cos(angle) * radius, height * 0.45 - 0.04, Math.sin(angle) * radius);
    blade.rotation.set(Math.sin(angle) * 0.28, angle, -Math.cos(angle) * 0.28);
    canopy.add(blade);
  }
  group.add(canopy);
  return group;
}

export function createShrubBushAssembly(foliageMat: THREE.MeshPhysicalMaterial): THREE.Group {
  const group = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 0.28, 8), createBarkMaterial());
  stem.position.y = 0.14;
  group.add(stem);

  const puffs: Array<[number, number, number, number]> = [
    [0, 0.45, 0, 0.42],
    [0.28, 0.36, 0.14, 0.32],
    [-0.26, 0.34, 0.12, 0.3],
    [0.05, 0.35, -0.26, 0.31],
  ];
  for (const [x, y, z, r] of puffs) {
    const lobe = tagPrimary(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), foliageMat));
    lobe.position.set(x, y, z);
    group.add(lobe);
  }

  const blossomMat = new THREE.MeshStandardMaterial({ color: 0xf4a261, roughness: 0.45, metalness: 0.05 });
  const blossoms: Array<[number, number, number]> = [
    [0.18, 0.68, 0.24],
    [-0.22, 0.56, 0.22],
    [0.32, 0.48, -0.1],
    [-0.08, 0.75, -0.18],
  ];
  for (const [x, y, z] of blossoms) {
    const bud = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), blossomMat);
    bud.position.set(x, y, z);
    group.add(bud);
  }
  return group;
}

export function createBoulderAssembly(rockMat: THREE.MeshPhysicalMaterial): THREE.Group {
  const group = new THREE.Group();
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x4b7744, roughness: 0.88, metalness: 0 });

  const mainMass = tagPrimary(new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 0), rockMat));
  mainMass.position.set(0, 0.38, 0);
  mainMass.scale.set(1.18, 0.78, 1.02);
  mainMass.rotation.set(0.2, 0.5, 0.1);

  const sideStone = tagPrimary(new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 0), rockMat));
  sideStone.position.set(0.46, 0.24, 0.18);
  sideStone.rotation.set(0.4, 1.1, 0.2);

  const rearStone = tagPrimary(new THREE.Mesh(new THREE.DodecahedronGeometry(0.34, 0), rockMat));
  rearStone.position.set(-0.38, 0.22, -0.22);
  rearStone.rotation.set(0.1, 0.8, 0.5);

  const mossCap = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 1), mossMat);
  mossCap.position.set(-0.08, 0.68, 0.06);
  mossCap.scale.set(1.15, 0.32, 0.95);

  group.add(mainMass, sideStone, rearStone, mossCap);
  return group;
}

export function createRockClusterAssembly(rockMat: THREE.MeshPhysicalMaterial): THREE.Group {
  const group = new THREE.Group();
  const specs: Array<[number, number, number, number, number]> = [
    [0, 0.34, 0, 0.44, 0.4],
    [0.42, 0.2, 0.24, 0.28, 1.2],
    [-0.38, 0.22, 0.18, 0.3, 2.1],
    [0.14, 0.16, -0.36, 0.24, 0.9],
    [-0.22, 0.14, -0.28, 0.2, 1.7],
  ];
  for (const [x, y, z, r, rotY] of specs) {
    const rock = tagPrimary(new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), rockMat));
    rock.position.set(x, y, z);
    rock.rotation.set(0.25, rotY, 0.15);
    rock.scale.y = 0.82;
    group.add(rock);
  }
  return group;
}
