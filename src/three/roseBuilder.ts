import * as THREE from 'three';
import { RoseTone } from '../components/RoseBloom';
import { clamp01, easeOutCubic } from '../utils/bloomSequence';
import { computeRosePetalPose, evaluateRosePetalPoint } from './petalMath';
import { ProceduralTextureSet, ROSE_PALETTES } from './proceduralTextures';

interface PetalPivot {
  pivot: THREE.Group;
  whorlRatio: number;
  baseTiltOffset: number;
  baseY: number;
  baseRadius: number;
  azimuth: number;
}

export interface RoseRig {
  id: string;
  group: THREE.Group;
  hitProxy: THREE.Mesh;
  petals: PetalPivot[];
  sepals: THREE.Group[];
  material: THREE.MeshPhysicalMaterial;
  selectionRing: THREE.Mesh;
  dispose: () => void;
}

function buildRosePetalGeometry(
  widthMax: number,
  height: number,
  cupDepth: number,
  curlStrength: number,
  uSegs = 12,
  vSegs = 14,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = (iu / uSegs) * 2 - 1;
      const pt = evaluateRosePetalPoint(u, v, widthMax, height, cupDepth, curlStrength);
      positions.push(pt.x, pt.y, pt.z);
      uvs.push(iu / uSegs, v);
    }
  }

  const stride = uSegs + 1;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildSepalGeometry(length: number, width: number): THREE.BufferGeometry {
  const uSegs = 6;
  const vSegs = 10;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const taper = Math.sin(Math.pow(v, 0.55) * Math.PI) * (1 - v * 0.45);
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = (iu / uSegs) * 2 - 1;
      const x = u * width * taper;
      const y = v * length;
      const z = -Math.sin(v * Math.PI * 0.7) * 0.04 + Math.pow(v, 2) * 0.08;
      positions.push(x, y, z);
      uvs.push(iu / uSegs, v);
    }
  }

  const stride = uSegs + 1;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function createRealisticRose(
  id: string,
  tone: RoseTone,
  textures: ProceduralTextureSet,
  castShadow: boolean,
): RoseRig {
  const group = new THREE.Group();
  const palette = ROSE_PALETTES[tone];

  const material = new THREE.MeshPhysicalMaterial({
    map: textures.roseMaps[tone],
    bumpMap: textures.petalBumpMap,
    bumpScale: 0.016,
    color: 0xffffff,
    roughness: 0.68,
    metalness: 0.0,
    envMapIntensity: 0.22,
    sheen: 0.52,
    sheenRoughness: 0.56,
    sheenColor: new THREE.Color(palette.sheen),
    side: THREE.DoubleSide,
  });

  // 1. Receptacle cup (bottom-center green floral base)
  const receptaclePoints = [
    new THREE.Vector2(0.0, -0.12),
    new THREE.Vector2(0.04, -0.08),
    new THREE.Vector2(0.095, -0.01),
    new THREE.Vector2(0.1, 0.03),
    new THREE.Vector2(0.0, 0.04),
  ];
  const receptacleGeo = new THREE.LatheGeometry(receptaclePoints, 14);
  const receptacleMat = new THREE.MeshStandardMaterial({
    color: 0x36543a,
    roughness: 0.5,
    metalness: 0.02,
  });
  const receptacle = new THREE.Mesh(receptacleGeo, receptacleMat);
  receptacle.castShadow = castShadow;
  group.add(receptacle);

  // 2. 5 Calyx Sepals tucked strictly beneath the base so they never poke through petals
  const sepalGeo = buildSepalGeometry(0.22, 0.046);
  const sepalMat = new THREE.MeshStandardMaterial({
    map: textures.leafMap,
    color: 0x7e9e82,
    roughness: 0.48,
    side: THREE.DoubleSide,
  });
  const sepals: THREE.Group[] = [];
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 + 0.3;
    const holder = new THREE.Group();
    holder.rotation.y = angle;
    const pivot = new THREE.Group();
    pivot.position.set(0, -0.035, 0.072);
    const mesh = new THREE.Mesh(sepalGeo, sepalMat);
    mesh.castShadow = castShadow;
    pivot.add(mesh);
    holder.add(pivot);
    group.add(holder);
    sepals.push(pivot);
  }

  // 3. 28 Phyllotaxis Petals across 4 concentric whorls (golden angle 137.508 deg)
  const goldenAngle = 2.3999632;
  const totalPetals = 28;
  const geometriesToDispose: THREE.BufferGeometry[] = [receptacleGeo, sepalGeo];

  // Smooth, non-intersecting rounded petals with authentic rolled outer lip curl
  const whorlGeos = [
    buildRosePetalGeometry(0.105, 0.21, 0.055, 0.016, 20, 20),
    buildRosePetalGeometry(0.155, 0.255, 0.068, 0.036, 20, 20),
    buildRosePetalGeometry(0.205, 0.3, 0.078, 0.058, 20, 20),
    buildRosePetalGeometry(0.248, 0.34, 0.084, 0.082, 20, 20),
  ];
  geometriesToDispose.push(...whorlGeos);

  // Tight tucked inner rosebud heart nestled inside the innermost petal spiral
  const budCoreGeo = new THREE.ConeGeometry(0.032, 0.16, 16, 1, false);
  budCoreGeo.translate(0, 0.12, 0);
  geometriesToDispose.push(budCoreGeo);
  const budCore = new THREE.Mesh(budCoreGeo, material);
  group.add(budCore);

  const petals: PetalPivot[] = [];

  for (let i = 0; i < totalPetals; i++) {
    const whorlRatio = i / (totalPetals - 1); // 0 = innermost, 1 = outermost
    const tier = i < 6 ? 0 : i < 13 ? 1 : i < 21 ? 2 : 3;
    const azimuth = i * goldenAngle;

    // Monotonically separated radius and stepped vertical base prevent petal clipping
    const radius = 0.022 + whorlRatio * 0.115;
    const baseY = 0.06 - whorlRatio * 0.055;

    const radialHolder = new THREE.Group();
    radialHolder.rotation.y = azimuth;

    const pivot = new THREE.Group();
    pivot.position.set(0, baseY, radius);

    const mesh = new THREE.Mesh(whorlGeos[tier], material);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    pivot.add(mesh);

    radialHolder.add(pivot);
    group.add(radialHolder);

    petals.push({
      pivot,
      whorlRatio,
      baseTiltOffset: 0,
      baseY,
      baseRadius: radius,
      azimuth,
    });
  }

  // 4. Subtle selection ring around bloom
  const ringGeo = new THREE.RingGeometry(0.38, 0.405, 36);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xf7c5d0,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const selectionRing = new THREE.Mesh(ringGeo, ringMat);
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.position.y = 0.22;
  group.add(selectionRing);
  geometriesToDispose.push(ringGeo);

  // 5. Proxy sphere for crisp, fast raycasting
  const proxyGeo = new THREE.SphereGeometry(0.36, 10, 10);
  const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitProxy = new THREE.Mesh(proxyGeo, proxyMat);
  hitProxy.position.y = 0.2;
  hitProxy.layers.set(1);
  hitProxy.userData.flowerId = id;
  group.add(hitProxy);
  geometriesToDispose.push(proxyGeo);

  return {
    id,
    group,
    hitProxy,
    petals,
    sepals,
    material,
    selectionRing,
    dispose: () => {
      geometriesToDispose.forEach((g) => g.dispose());
      material.dispose();
      receptacleMat.dispose();
      sepalMat.dispose();
      ringMat.dispose();
      proxyMat.dispose();
    },
  };
}

export function updateRoseBloom(
  rig: RoseRig,
  progress: number,
  isSelected: boolean,
  budVisibility: number,
): void {
  const p = clamp01(progress);
  const overallScale = 0.24 + 0.76 * easeOutCubic(Math.max(p, budVisibility * 0.28));
  rig.group.scale.setScalar(overallScale);
  rig.group.visible = overallScale > 0.04;

  // Update every petal pivot smoothly from closed bud -> full bloom
  for (let i = 0; i < rig.petals.length; i++) {
    const item = rig.petals[i];
    const pose = computeRosePetalPose(p, item.whorlRatio);
    item.pivot.rotation.x = pose.tiltRad + item.baseTiltOffset * p;
    item.pivot.scale.setScalar(pose.scale);
  }

  // Sepals fold cleanly downward beneath the flower head
  const sepalAngle = 1.15 + 0.95 * easeOutCubic(p);
  for (let i = 0; i < rig.sepals.length; i++) {
    rig.sepals[i].rotation.x = sepalAngle;
  }

  // Selection highlight via gentle warm velvet glow (no intersecting ring)
  const ringMat = rig.selectionRing.material as THREE.MeshBasicMaterial;
  ringMat.opacity = 0;
  rig.material.emissive.setHex(isSelected ? 0x450d1d : 0x000000);
  rig.material.emissiveIntensity = isSelected ? 0.35 : 0;
}
