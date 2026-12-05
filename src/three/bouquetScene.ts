import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { BouquetMetrics } from '../utils/bloomSequence';
import { createRealisticLily, LilyRig, updateLilyBloom } from './lilyBuilder';
import { createProceduralTextureSet, ProceduralTextureSet } from './proceduralTextures';
import { createRealisticRose, RoseRig, updateRoseBloom } from './roseBuilder';
import { RoseTone } from '../components/RoseBloom';

export interface BouquetSceneHandle {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  bouquetRoot: THREE.Group;
  interactables: THREE.Object3D[];
  updateFromMetrics: (metrics: BouquetMetrics, selectedFlowerId: string | null, timeSec: number) => void;
  dispose: () => void;
}

function buildCurvedLeafGeometry(): THREE.BufferGeometry {
  const uSegs = 8;
  const vSegs = 12;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const widthProfile = Math.sin(Math.pow(v, 0.72) * Math.PI) * 0.135;
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = (iu / uSegs) * 2 - 1;
      const x = u * widthProfile;
      const y = v * 0.34;
      const z = -Math.sin(v * Math.PI * 0.85) * 0.05 + Math.abs(u) * 0.01;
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

export function createBouquetScene(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
): BouquetSceneHandle {
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 40);
  camera.position.set(0.08, 1.5, 4.95);

  // Studio PBR reflections
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.32;
  pmremGenerator.dispose();

  // Warm / cool 3-point studio lighting rig calibrated for lush rose fold contrast
  const hemiLight = new THREE.HemisphereLight(0xcdd6eb, 0x260c14, 0.52);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffe9d6, 1.4);
  keyLight.position.set(3.2, 5.2, 4.0);
  if (!isSoftwareGl) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -2.5;
    keyLight.shadow.camera.right = 2.5;
    keyLight.shadow.camera.top = 3;
    keyLight.shadow.camera.bottom = -2;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  scene.add(keyLight);

  // Soft rose rim light from behind to trace translucent edges
  const rimLight = new THREE.DirectionalLight(0xf38ea7, 0.85);
  rimLight.position.set(-2.6, 2.8, -3.5);
  scene.add(rimLight);

  const fillLight = new THREE.PointLight(0xffccd8, 0.45, 12, 1.5);
  fillLight.position.set(-2.2, 1.2, 2.8);
  scene.add(fillLight);

  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
  const textures: ProceduralTextureSet = createProceduralTextureSet(maxAnisotropy);

  // Soft radial grounding shadow disc beneath bouquet
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sCtx = shadowCanvas.getContext('2d')!;
  const sGrad = sCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  sGrad.addColorStop(0, 'rgba(0,0,0,0.62)');
  sGrad.addColorStop(0.55, 'rgba(0,0,0,0.2)');
  sGrad.addColorStop(1, 'rgba(0,0,0,0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 128, 128);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.0, 3.0),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    }),
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -1.62;
  scene.add(shadowPlane);

  const bouquetRoot = new THREE.Group();
  bouquetRoot.position.y = -0.15;
  scene.add(bouquetRoot);

  const geometriesToDispose: THREE.BufferGeometry[] = [shadowPlane.geometry];
  const materialsToDispose: THREE.Material[] = [shadowPlane.material];

  // 1. Sleek Transparent Clear-Organza Wrap Cone hugging the bouquet collar
  const wrapPoints = [
    new THREE.Vector2(0.05, -1.32),
    new THREE.Vector2(0.13, -1.06),
    new THREE.Vector2(0.21, -0.68), // Waist at y = -0.68, r = 0.21
    new THREE.Vector2(0.49, -0.24),
    new THREE.Vector2(0.67, -0.02),
    new THREE.Vector2(0.64, 0.0),
  ];
  const wrapGeo = new THREE.LatheGeometry(wrapPoints, 36);
  const wrapMat = new THREE.MeshPhysicalMaterial({
    color: 0xf7e4eb,
    roughness: 0.18,
    metalness: 0.0,
    clearcoat: 0.8,
    clearcoatRoughness: 0.14,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const wrapMesh = new THREE.Mesh(wrapGeo, wrapMat);
  wrapMesh.renderOrder = 6;
  bouquetRoot.add(wrapMesh);
  geometriesToDispose.push(wrapGeo);
  materialsToDispose.push(wrapMat);

  // Crisp translucent edge trim along top lip of organza wrap
  const wrapLipGeo = new THREE.TorusGeometry(0.655, 0.009, 8, 44);
  wrapLipGeo.rotateX(Math.PI / 2);
  const wrapLipMat = new THREE.MeshBasicMaterial({
    color: 0xfbe0e9,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
  });
  const wrapLipMesh = new THREE.Mesh(wrapLipGeo, wrapLipMat);
  wrapLipMesh.position.y = -0.01;
  wrapLipMesh.renderOrder = 7;
  wrapMesh.add(wrapLipMesh);
  geometriesToDispose.push(wrapLipGeo);
  materialsToDispose.push(wrapLipMat);

  // 2. Crimson Satin Ribbon Band hugging the OUTSIDE of the wrap waist (r = 0.236 > 0.21)
  const ribbonGroup = new THREE.Group();
  ribbonGroup.position.set(0, -0.68, 0);
  const ribbonMat = new THREE.MeshPhysicalMaterial({
    color: 0xb62749,
    roughness: 0.3,
    metalness: 0.06,
    clearcoat: 0.4,
    clearcoatRoughness: 0.25,
    sheen: 0.65,
    sheenColor: new THREE.Color(0xff9bb1),
  });
  materialsToDispose.push(ribbonMat);

  const bandGeo = new THREE.TorusGeometry(0.236, 0.028, 12, 36);
  bandGeo.rotateX(Math.PI / 2);
  const bandMesh = new THREE.Mesh(bandGeo, ribbonMat);
  ribbonGroup.add(bandMesh);
  geometriesToDispose.push(bandGeo);

  const knotGeo = new THREE.SphereGeometry(0.052, 14, 14);
  knotGeo.scale(1.15, 0.85, 0.75);
  const knotMesh = new THREE.Mesh(knotGeo, ribbonMat);
  knotMesh.position.set(0, 0, 0.255);
  ribbonGroup.add(knotMesh);
  geometriesToDispose.push(knotGeo);

  // Bow loops + flowing tails strictly outside the wrap cone
  const bowCurves = [
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0.25),
      new THREE.Vector3(-0.14, 0.11, 0.31),
      new THREE.Vector3(-0.21, 0.02, 0.29),
      new THREE.Vector3(-0.11, -0.04, 0.26),
      new THREE.Vector3(0, 0, 0.25),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0.25),
      new THREE.Vector3(0.14, 0.11, 0.31),
      new THREE.Vector3(0.21, 0.02, 0.29),
      new THREE.Vector3(0.11, -0.04, 0.26),
      new THREE.Vector3(0, 0, 0.25),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.02, -0.02, 0.255),
      new THREE.Vector3(-0.09, -0.21, 0.27),
      new THREE.Vector3(-0.18, -0.43, 0.21),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.02, -0.02, 0.255),
      new THREE.Vector3(0.09, -0.21, 0.27),
      new THREE.Vector3(0.18, -0.43, 0.21),
    ]),
  ];
  for (const curve of bowCurves) {
    const tGeo = new THREE.TubeGeometry(curve, 18, 0.024, 8, false);
    const tMesh = new THREE.Mesh(tGeo, ribbonMat);
    tMesh.castShadow = !isSoftwareGl;
    ribbonGroup.add(tMesh);
    geometriesToDispose.push(tGeo);
  }
  bouquetRoot.add(ribbonGroup);

  // 3. Tightly Bundled Stems tucked neatly inside the wrap tie down to cut ends
  const stemsGroup = new THREE.Group();
  bouquetRoot.add(stemsGroup);

  const stemMat = new THREE.MeshStandardMaterial({
    color: 0x345439,
    roughness: 0.52,
    metalness: 0.02,
  });
  materialsToDispose.push(stemMat);

  interface FlowerSlot {
    id: string;
    noteId: string;
    kind: 'lily' | 'rose';
    tone?: RoseTone;
    pos: [number, number, number];
    rot: [number, number, number];
    scale: number;
    metricIndex: number;
  }

  // Full 360-degree 15-bloom bouquet (3 Lilies + 12 Roses) seated flush inside the wrap rim so no bare gap shows from any side
  const flowerSlots: FlowerSlot[] = [
    // 3 Oriental Lilies in the upper crown
    { id: 'lily-1', noteId: 'lily-1', kind: 'lily', pos: [0.0, 0.78, -0.14], rot: [0.18, 0, 0], scale: 0.94, metricIndex: 0 },
    { id: 'lily-2', noteId: 'lily-2', kind: 'lily', pos: [-0.62, 0.54, -0.12], rot: [0.22, 0.35, 0.45], scale: 0.84, metricIndex: 1 },
    { id: 'lily-3', noteId: 'lily-3', kind: 'lily', pos: [0.62, 0.54, -0.12], rot: [0.22, -0.35, -0.45], scale: 0.84, metricIndex: 2 },

    // 5 Primary Interactive Roses forming the lush front-and-heart dome
    { id: 'rose-1', noteId: 'rose-1', kind: 'rose', tone: 'crimson', pos: [0.0, 0.3, 0.25], rot: [0.48, 0.08, 0], scale: 1.05, metricIndex: 0 },
    { id: 'rose-2', noteId: 'rose-2', kind: 'rose', tone: 'blush', pos: [-0.48, 0.2, 0.16], rot: [0.46, 0.38, 0.42], scale: 0.94, metricIndex: 1 },
    { id: 'rose-3', noteId: 'rose-3', kind: 'rose', tone: 'deepRose', pos: [0.48, 0.2, 0.16], rot: [0.46, -0.38, -0.42], scale: 0.94, metricIndex: 2 },
    { id: 'rose-4', noteId: 'rose-4', kind: 'rose', tone: 'velvet', pos: [-0.26, -0.02, 0.42], rot: [0.76, 0.18, 0.24], scale: 0.92, metricIndex: 3 },
    { id: 'rose-5', noteId: 'rose-5', kind: 'rose', tone: 'blush', pos: [0.26, -0.02, 0.42], rot: [0.76, -0.18, -0.24], scale: 0.92, metricIndex: 4 },

    // 7 Filler Roses wrapping the sides, back, and lower rim collar 360° around the cone opening
    { id: 'rose-f1', noteId: 'rose-2', kind: 'rose', tone: 'deepRose', pos: [-0.45, 0.04, -0.26], rot: [-0.36, 0.35, 0.72], scale: 0.92, metricIndex: 1 },
    { id: 'rose-f2', noteId: 'rose-3', kind: 'rose', tone: 'crimson', pos: [0.45, 0.04, -0.26], rot: [-0.36, -0.35, -0.72], scale: 0.92, metricIndex: 2 },
    { id: 'rose-f3', noteId: 'rose-4', kind: 'rose', tone: 'blush', pos: [0.0, 0.02, -0.45], rot: [-0.78, 0.0, 0.0], scale: 0.95, metricIndex: 3 },
    { id: 'rose-f4', noteId: 'rose-5', kind: 'rose', tone: 'crimson', pos: [0.0, 0.36, -0.22], rot: [-0.26, 0.1, 0], scale: 0.9, metricIndex: 4 },
    { id: 'rose-f5', noteId: 'rose-1', kind: 'rose', tone: 'blush', pos: [-0.52, -0.02, 0.02], rot: [0.1, 0.2, 0.85], scale: 0.88, metricIndex: 0 },
    { id: 'rose-f6', noteId: 'rose-3', kind: 'rose', tone: 'velvet', pos: [0.52, -0.02, 0.02], rot: [0.1, -0.2, -0.85], scale: 0.88, metricIndex: 2 },
    { id: 'rose-f7', noteId: 'rose-4', kind: 'rose', tone: 'deepRose', pos: [0.0, -0.08, 0.06], rot: [0.22, 0, 0], scale: 0.85, metricIndex: 3 },
  ];

  // Stems converge neatly into a tight central bundle below the collar
  for (let i = 0; i < flowerSlots.length; i++) {
    const slot = flowerSlots[i];
    const [tx, ty, tz] = slot.pos;
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(tx * 0.06, -1.24, tz * 0.06),
      new THREE.Vector3(tx * 0.14, -0.68, tz * 0.14),
      new THREE.Vector3(tx * 0.42, Math.min(-0.08, ty - 0.14), tz * 0.42),
    ]);
    const stemGeo = new THREE.TubeGeometry(stemCurve, 12, slot.kind === 'lily' ? 0.022 : 0.019, 7, false);
    const stemMesh = new THREE.Mesh(stemGeo, stemMat);
    stemsGroup.add(stemMesh);
    geometriesToDispose.push(stemGeo);
  }

  // Lush collar of 20 tucked outward-arching leaves strictly below/around the rim (never slicing across front roses)
  const leafGeo = buildCurvedLeafGeometry();
  const leafMat = new THREE.MeshPhysicalMaterial({
    map: textures.leafMap,
    color: 0xffffff,
    roughness: 0.36,
    metalness: 0.02,
    clearcoat: 0.25,
    clearcoatRoughness: 0.35,
    side: THREE.DoubleSide,
  });
  geometriesToDispose.push(leafGeo);
  materialsToDispose.push(leafMat);

  const foliageGroup = new THREE.Group();
  const leafRingCount = 20;
  for (let i = 0; i < leafRingCount; i++) {
    const angle = (i / leafRingCount) * Math.PI * 2;
    const radius = 0.46 + (i % 2) * 0.09;
    const lMesh = new THREE.Mesh(leafGeo, leafMat);
    lMesh.position.set(
      Math.sin(angle) * radius,
      -0.06 + (i % 2) * 0.04,
      Math.cos(angle) * radius,
    );
    lMesh.rotation.order = 'YXZ';
    lMesh.rotation.y = angle;
    // Pitch leaves cleanly outward around the rim so they frame the underside of the roses
    lMesh.rotation.x = 1.18 + (i % 3) * 0.08;
    lMesh.scale.setScalar(0.95 + (i % 3) * 0.1);
    lMesh.castShadow = !isSoftwareGl;
    foliageGroup.add(lMesh);
  }
  bouquetRoot.add(foliageGroup);

  // 4. Delicate Baby's Breath sprigs placed strictly in the crevices between lilies and outer roses
  const creviceCenters: Array<[number, number, number]> = [
    [-0.36, 0.56, 0.02],
    [0.36, 0.56, 0.02],
    [-0.64, 0.22, -0.02],
    [0.64, 0.22, -0.02],
    [0.0, 0.55, -0.28],
    [-0.32, 0.32, -0.36],
    [0.32, 0.32, -0.36],
    [-0.46, 0.14, 0.32],
    [0.46, 0.14, 0.32],
  ];
  const bbPositions: Array<[number, number, number]> = [];
  for (let c = 0; c < creviceCenters.length; c++) {
    const [cx, cy, cz] = creviceCenters[c];
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2 + c * 0.7;
      bbPositions.push([
        cx + Math.cos(a) * 0.045,
        cy + (k - 1) * 0.032,
        cz + Math.sin(a) * 0.045,
      ]);
    }
  }
  const bbGeo = new THREE.SphereGeometry(0.017, 8, 8);
  const bbMat = new THREE.MeshStandardMaterial({
    color: 0xfff8f2,
    roughness: 0.35,
    emissive: 0x291e1a,
    emissiveIntensity: 0.35,
  });
  const bbInstanced = new THREE.InstancedMesh(bbGeo, bbMat, bbPositions.length);
  bbInstanced.frustumCulled = false;
  const _dummy = new THREE.Object3D();
  geometriesToDispose.push(bbGeo);
  materialsToDispose.push(bbMat);
  bouquetRoot.add(bbInstanced);

  // 5. Build the 3 Lilies & 9 Realistic Roses
  const lilies: Array<{ rig: LilyRig; metricIndex: number; noteId: string }> = [];
  const roses: Array<{ rig: RoseRig; metricIndex: number; noteId: string }> = [];
  const interactables: THREE.Object3D[] = [];

  for (const slot of flowerSlots) {
    if (slot.kind === 'lily') {
      const rig = createRealisticLily(slot.noteId, textures, !isSoftwareGl);
      rig.group.position.set(slot.pos[0], slot.pos[1], slot.pos[2]);
      rig.group.rotation.set(slot.rot[0], slot.rot[1], slot.rot[2]);
      bouquetRoot.add(rig.group);
      interactables.push(rig.hitProxy);
      lilies.push({ rig, metricIndex: slot.metricIndex, noteId: slot.noteId });
    } else {
      const rig = createRealisticRose(slot.noteId, slot.tone ?? 'crimson', textures, !isSoftwareGl);
      rig.group.position.set(slot.pos[0], slot.pos[1], slot.pos[2]);
      rig.group.rotation.set(slot.rot[0], slot.rot[1], slot.rot[2]);
      bouquetRoot.add(rig.group);
      interactables.push(rig.hitProxy);
      roses.push({ rig, metricIndex: slot.metricIndex, noteId: slot.noteId });
    }
  }

  const lilyBaseScales = flowerSlots.filter((s) => s.kind === 'lily').map((s) => s.scale);
  const roseBaseScales = flowerSlots.filter((s) => s.kind === 'rose').map((s) => s.scale);

  const updateFromMetrics = (
    metrics: BouquetMetrics,
    selectedFlowerId: string | null,
    timeSec: number,
  ) => {
    // Calm, gentle breathing sway
    bouquetRoot.rotation.y = Math.sin(timeSec * 0.42) * 0.035;
    bouquetRoot.rotation.z = Math.sin(timeSec * 0.3) * 0.012;

    const stemS = 0.25 + 0.75 * metrics.stemProgress;
    stemsGroup.scale.set(1, stemS, 1);
    wrapMesh.scale.setScalar(0.85 + 0.15 * metrics.stemProgress);
    ribbonGroup.scale.setScalar(0.3 + 0.7 * metrics.ribbonProgress);
    ribbonGroup.visible = metrics.ribbonProgress > 0.02;
    foliageGroup.scale.setScalar(0.2 + 0.8 * metrics.foliageProgress);
    foliageGroup.visible = metrics.foliageProgress > 0.02;

    const budVis = Math.max(0, (metrics.stemProgress - 0.35) / 0.65);

    for (let i = 0; i < lilies.length; i++) {
      const { rig, metricIndex, noteId } = lilies[i];
      const lp = metrics.lilyProgresses[metricIndex] ?? 0;
      updateLilyBloom(rig, lp, selectedFlowerId === noteId, budVis);
      rig.group.scale.multiplyScalar(lilyBaseScales[i]);
    }

    for (let i = 0; i < roses.length; i++) {
      const { rig, metricIndex, noteId } = roses[i];
      const rp = metrics.roseProgresses[metricIndex] ?? 0;
      updateRoseBloom(rig, rp, selectedFlowerId === noteId, budVis);
      rig.group.scale.multiplyScalar(roseBaseScales[i]);
    }

    const bbScale = metrics.babysBreathProgress;
    bbInstanced.visible = bbScale > 0.02;
    if (bbInstanced.visible) {
      for (let i = 0; i < bbPositions.length; i++) {
        const [bx, by, bz] = bbPositions[i];
        _dummy.position.set(bx, by, bz);
        _dummy.scale.setScalar(bbScale * (0.85 + (i % 3) * 0.15));
        _dummy.updateMatrix();
        bbInstanced.setMatrixAt(i, _dummy.matrix);
      }
      bbInstanced.instanceMatrix.needsUpdate = true;
    }

    fillLight.intensity = 0.45 + metrics.glowIntensity * 0.35;
  };

  return {
    scene,
    camera,
    bouquetRoot,
    interactables,
    updateFromMetrics,
    dispose: () => {
      lilies.forEach((l) => l.rig.dispose());
      roses.forEach((r) => r.rig.dispose());
      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
      textures.dispose();
      shadowTex.dispose();
      envTex.dispose();
    },
  };
}
