import * as THREE from 'three';
import { clamp01, easeInOutSine, easeOutCubic } from '../utils/bloomSequence';
import { evaluateLilyPetalPoint } from './petalMath';
import { ProceduralTextureSet } from './proceduralTextures';

export interface LilyRig {
  id: string;
  group: THREE.Group;
  hitProxy: THREE.Mesh;
  outerPetals: THREE.Group[];
  innerPetals: THREE.Group[];
  stamens: THREE.Group;
  material: THREE.MeshPhysicalMaterial;
  selectionRing: THREE.Mesh;
  dispose: () => void;
}

function buildLilyPetalGeometry(
  widthMax: number,
  height: number,
  recurve: number,
): THREE.BufferGeometry {
  const uSegs = 10;
  const vSegs = 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = (iu / uSegs) * 2 - 1;
      const pt = evaluateLilyPetalPoint(u, v, widthMax, height, recurve);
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

export function createRealisticLily(
  id: string,
  textures: ProceduralTextureSet,
  castShadow: boolean,
): LilyRig {
  const group = new THREE.Group();
  const geometriesToDispose: THREE.BufferGeometry[] = [];

  const material = new THREE.MeshPhysicalMaterial({
    map: textures.lilyMap,
    bumpMap: textures.petalBumpMap,
    bumpScale: 0.01,
    color: 0xffffff,
    roughness: 0.42,
    metalness: 0.0,
    clearcoat: 0.18,
    clearcoatRoughness: 0.45,
    sheen: 0.55,
    sheenColor: new THREE.Color(0xffe6ec),
    side: THREE.DoubleSide,
  });

  // Base receptacle
  const baseGeo = new THREE.CylinderGeometry(0.055, 0.028, 0.12, 10);
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x5c7f57,
    roughness: 0.45,
  });
  const baseMesh = new THREE.Mesh(baseGeo, baseMat);
  baseMesh.position.y = -0.04;
  group.add(baseMesh);
  geometriesToDispose.push(baseGeo);

  // Outer 3 sepals + Inner 3 broader petals
  const outerGeo = buildLilyPetalGeometry(0.175, 0.72, 0.22);
  const innerGeo = buildLilyPetalGeometry(0.215, 0.7, 0.19);
  geometriesToDispose.push(outerGeo, innerGeo);

  const outerPetals: THREE.Group[] = [];
  const innerPetals: THREE.Group[] = [];

  for (let i = 0; i < 3; i++) {
    const holder = new THREE.Group();
    holder.rotation.y = (i * Math.PI * 2) / 3;
    const pivot = new THREE.Group();
    pivot.position.set(0, 0.02, 0.03);
    const mesh = new THREE.Mesh(outerGeo, material);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    pivot.add(mesh);
    holder.add(pivot);
    group.add(holder);
    outerPetals.push(pivot);
  }

  for (let i = 0; i < 3; i++) {
    const holder = new THREE.Group();
    holder.rotation.y = (i * Math.PI * 2) / 3 + Math.PI / 3;
    const pivot = new THREE.Group();
    pivot.position.set(0, 0.03, 0.025);
    const mesh = new THREE.Mesh(innerGeo, material);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    pivot.add(mesh);
    holder.add(pivot);
    group.add(holder);
    innerPetals.push(pivot);
  }

  // 6 Curved Stamens + Golden Pollen Anthers + Central Pistil
  const stamens = new THREE.Group();
  const filamentMat = new THREE.MeshStandardMaterial({
    color: 0xe6eed1,
    roughness: 0.4,
  });
  const antherMat = new THREE.MeshStandardMaterial({
    color: 0xd48e2a,
    roughness: 0.55,
  });
  const antherGeo = new THREE.CapsuleGeometry(0.015, 0.055, 4, 8);
  geometriesToDispose.push(antherGeo);

  for (let i = 0; i < 6; i++) {
    const angle = (i * Math.PI * 2) / 6;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.03, 0),
      new THREE.Vector3(Math.sin(angle) * 0.05, 0.2, Math.cos(angle) * 0.05),
      new THREE.Vector3(Math.sin(angle) * 0.14, 0.38, Math.cos(angle) * 0.14),
    ]);
    const filGeo = new THREE.TubeGeometry(curve, 10, 0.006, 6, false);
    geometriesToDispose.push(filGeo);
    const filMesh = new THREE.Mesh(filGeo, filamentMat);
    stamens.add(filMesh);

    const anther = new THREE.Mesh(antherGeo, antherMat);
    anther.position.set(Math.sin(angle) * 0.14, 0.39, Math.cos(angle) * 0.14);
    anther.rotation.z = Math.cos(angle) * 0.8;
    anther.rotation.x = -Math.sin(angle) * 0.8;
    stamens.add(anther);
  }

  // Central green pistil
  const pistilGeo = new THREE.CylinderGeometry(0.009, 0.006, 0.38, 8);
  pistilGeo.translate(0, 0.21, 0);
  const pistil = new THREE.Mesh(pistilGeo, baseMat);
  stamens.add(pistil);
  geometriesToDispose.push(pistilGeo);

  group.add(stamens);

  // Selection ring
  const ringGeo = new THREE.RingGeometry(0.58, 0.61, 36);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xf7c5d0,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const selectionRing = new THREE.Mesh(ringGeo, ringMat);
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.position.y = 0.24;
  group.add(selectionRing);
  geometriesToDispose.push(ringGeo);

  // Proxy raycast sphere
  const proxyGeo = new THREE.SphereGeometry(0.52, 10, 10);
  const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
  const hitProxy = new THREE.Mesh(proxyGeo, proxyMat);
  hitProxy.position.y = 0.28;
  hitProxy.layers.set(1);
  hitProxy.userData.flowerId = id;
  group.add(hitProxy);
  geometriesToDispose.push(proxyGeo);

  return {
    id,
    group,
    hitProxy,
    outerPetals,
    innerPetals,
    stamens,
    material,
    selectionRing,
    dispose: () => {
      geometriesToDispose.forEach((g) => g.dispose());
      material.dispose();
      baseMat.dispose();
      filamentMat.dispose();
      antherMat.dispose();
      ringMat.dispose();
      proxyMat.dispose();
    },
  };
}

export function updateLilyBloom(
  rig: LilyRig,
  progress: number,
  isSelected: boolean,
  budVisibility: number,
): void {
  const p = clamp01(progress);
  const overallScale = 0.26 + 0.74 * easeOutCubic(Math.max(p, budVisibility * 0.28));
  rig.group.scale.setScalar(overallScale);
  rig.group.visible = overallScale > 0.04;

  const outerOpen = easeInOutSine(clamp01(p / 0.85));
  const innerOpen = easeInOutSine(clamp01((p - 0.14) / 0.86));
  const stamenScale = clamp01((p - 0.25) / 0.75);

  const outerTilt = 0.12 + outerOpen * 0.86;
  const innerTilt = 0.08 + innerOpen * 0.72;

  for (let i = 0; i < rig.outerPetals.length; i++) {
    rig.outerPetals[i].rotation.x = outerTilt;
  }
  for (let i = 0; i < rig.innerPetals.length; i++) {
    rig.innerPetals[i].rotation.x = innerTilt;
  }

  rig.stamens.scale.setScalar(0.2 + 0.8 * stamenScale);

  const ringMat = rig.selectionRing.material as THREE.MeshBasicMaterial;
  ringMat.opacity = 0;
  rig.material.emissive.setHex(isSelected ? 0x45202a : 0x000000);
  rig.material.emissiveIntensity = isSelected ? 0.25 : 0;
}
