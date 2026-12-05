import * as THREE from 'three';
import { RoseTone } from '../components/RoseBloom';

interface RosePalette {
  base: string;
  mid: string;
  edge: string;
  vein: string;
  sheen: string;
}

export const ROSE_PALETTES: Record<RoseTone, RosePalette> = {
  crimson: {
    base: '#190208',
    mid: '#7E0C28',
    edge: '#BF1940',
    vein: '#3B0412',
    sheen: '#E24568',
  },
  blush: {
    base: '#681632',
    mid: '#CE587B',
    edge: '#F39CB5',
    vein: '#8B2848',
    sheen: '#FFD1DF',
  },
  velvet: {
    base: '#120105',
    mid: '#5B071C',
    edge: '#991233',
    vein: '#2B030C',
    sheen: '#C43155',
  },
  deepRose: {
    base: '#3D0718',
    mid: '#AA2048',
    edge: '#DF4E76',
    vein: '#5E0E27',
    sheen: '#F786A6',
  },
};

export interface ProceduralTextureSet {
  roseMaps: Record<RoseTone, THREE.CanvasTexture>;
  petalBumpMap: THREE.CanvasTexture;
  lilyMap: THREE.CanvasTexture;
  leafMap: THREE.CanvasTexture;
  dispose: () => void;
}

function createRoseAlbedoTexture(palette: RosePalette, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Rich botanical gradient: deep shadowed claw -> saturated velvet blade -> luminous curled rim
  const grad = ctx.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0.0, palette.base);
  grad.addColorStop(0.26, palette.base);
  grad.addColorStop(0.58, palette.mid);
  grad.addColorStop(0.86, palette.edge);
  grad.addColorStop(1.0, palette.sheen);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Soft translucent rim light along the outer curved top & side margins
  const rimGlow = ctx.createRadialGradient(128, 128, 36, 128, 110, 138);
  rimGlow.addColorStop(0, 'rgba(0,0,0,0.08)');
  rimGlow.addColorStop(0.62, 'rgba(255,220,232,0.02)');
  rimGlow.addColorStop(0.88, 'rgba(255,225,235,0.12)');
  rimGlow.addColorStop(1, 'rgba(255,240,245,0.22)');
  ctx.fillStyle = rimGlow;
  ctx.fillRect(0, 0, 256, 256);

  // Delicate organic petal veining fanning upward
  ctx.strokeStyle = palette.vein;
  ctx.lineCap = 'round';
  for (let i = -11; i <= 11; i++) {
    ctx.beginPath();
    ctx.globalAlpha = 0.14 - Math.abs(i) * 0.007;
    ctx.lineWidth = 1.15;
    const startX = 128 + i * 2.1;
    const endX = 128 + i * 11.2;
    ctx.moveTo(startX, 256);
    ctx.quadraticCurveTo(128 + i * 6.0, 120, endX, 10);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

function createPetalBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  // Fine velvety micro-striations & veins
  for (let i = -14; i <= 14; i++) {
    ctx.beginPath();
    ctx.strokeStyle = i % 2 === 0 ? 'rgba(220,220,220,0.22)' : 'rgba(55,55,55,0.18)';
    ctx.lineWidth = 1.6;
    ctx.moveTo(128 + i * 2.2, 256);
    ctx.quadraticCurveTo(128 + i * 5.5, 132, 128 + i * 9.5, 0);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

function createLilyAlbedoTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // Soft lime throat -> blush midrib -> creamy pearlescent white
  const baseGrad = ctx.createLinearGradient(0, 256, 0, 0);
  baseGrad.addColorStop(0.0, '#DCE7C4');
  baseGrad.addColorStop(0.18, '#F6D6E0');
  baseGrad.addColorStop(0.5, '#FFF8F3');
  baseGrad.addColorStop(1.0, '#FFFFFF');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, 256, 256);

  // Central rose-blush midrib stripe
  const midGrad = ctx.createLinearGradient(96, 0, 160, 0);
  midGrad.addColorStop(0, 'rgba(235, 148, 170, 0)');
  midGrad.addColorStop(0.5, 'rgba(235, 148, 170, 0.58)');
  midGrad.addColorStop(1, 'rgba(235, 148, 170, 0)');
  ctx.fillStyle = midGrad;
  ctx.fillRect(96, 24, 64, 215);

  // Characteristic Oriental lily freckles near throat
  ctx.fillStyle = '#9E3150';
  const freckles = [
    [114, 198, 2.2],
    [138, 192, 2.0],
    [124, 176, 2.4],
    [108, 172, 1.8],
    [144, 168, 1.9],
    [118, 152, 1.7],
    [135, 146, 1.8],
    [127, 132, 1.5],
  ];
  for (const [fx, fy, fr] of freckles) {
    ctx.beginPath();
    ctx.arc(fx, fy, fr, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

function createLeafAlbedoTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0, '#29422F');
  grad.addColorStop(0.55, '#3E6046');
  grad.addColorStop(1, '#587F5F');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Midrib & lateral veins
  ctx.strokeStyle = 'rgba(148, 186, 150, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(128, 256);
  ctx.lineTo(128, 12);
  ctx.stroke();

  ctx.lineWidth = 1.4;
  for (let y = 220; y >= 48; y -= 26) {
    ctx.beginPath();
    ctx.moveTo(128, y);
    ctx.quadraticCurveTo(85, y - 14, 34, y - 34);
    ctx.moveTo(128, y);
    ctx.quadraticCurveTo(171, y - 14, 222, y - 34);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  texture.needsUpdate = true;
  return texture;
}

export function createProceduralTextureSet(maxAnisotropy: number): ProceduralTextureSet {
  const roseMaps: Record<RoseTone, THREE.CanvasTexture> = {
    crimson: createRoseAlbedoTexture(ROSE_PALETTES.crimson, maxAnisotropy),
    blush: createRoseAlbedoTexture(ROSE_PALETTES.blush, maxAnisotropy),
    velvet: createRoseAlbedoTexture(ROSE_PALETTES.velvet, maxAnisotropy),
    deepRose: createRoseAlbedoTexture(ROSE_PALETTES.deepRose, maxAnisotropy),
  };
  const petalBumpMap = createPetalBumpTexture(maxAnisotropy);
  const lilyMap = createLilyAlbedoTexture(maxAnisotropy);
  const leafMap = createLeafAlbedoTexture(maxAnisotropy);

  return {
    roseMaps,
    petalBumpMap,
    lilyMap,
    leafMap,
    dispose: () => {
      Object.values(roseMaps).forEach((t) => t.dispose());
      petalBumpMap.dispose();
      lilyMap.dispose();
      leafMap.dispose();
    },
  };
}
