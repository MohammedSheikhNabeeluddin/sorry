import { clamp01, easeInOutSine, easeOutCubic } from '../utils/bloomSequence';

export interface Point3D {
  x: number;
  y: number;
  z: number;
}

/**
 * Evaluates a smooth, corner-free sculpted 3D rose petal surface.
 * Uses a continuous elliptical dome profile on the upper edge (t >= 0.52) so petals
 * have organic rounded silhouettes without polygonal corners or sharp spikes.
 *
 * @param u Normalized width across petal in [-1, 1]
 * @param v Normalized height from base (0) to tip (1)
 * @param widthMax Maximum half-width of the petal blade
 * @param height Total petal length
 * @param cupDepth Inward cupping curvature depth
 * @param curlStrength Outward top-edge reflex curl
 */
export function evaluateRosePetalPoint(
  u: number,
  v: number,
  widthMax: number,
  height: number,
  cupDepth: number,
  curlStrength: number,
): Point3D {
  const vc = clamp01(v);
  const uc = Math.max(-1, Math.min(1, u));

  // Smooth teardrop-to-semicircle dome profile (0 at base, peak at v=0.52, smoothly rounded to 0 at v=1)
  let widthEnvelope: number;
  if (vc < 0.52) {
    const t = vc / 0.52;
    widthEnvelope = 0.14 + 0.86 * Math.sin(t * Math.PI * 0.5);
  } else {
    const t = (vc - 0.52) / 0.48;
    widthEnvelope = Math.sqrt(Math.max(0, 1 - t * t));
  }

  const x = uc * widthMax * widthEnvelope;

  // Smooth rounded dome along Y with soft natural outward reflex roll at upper lip
  const domeDrop = Math.pow(vc, 1.55) * (1 - Math.sqrt(Math.max(0, 1 - uc * uc * 0.72))) * 0.12 * height;
  const lipT = Math.max(0, vc - 0.64) / 0.36;
  const edgeRoll = Math.pow(lipT, 1.75) * curlStrength * (0.75 + 0.35 * uc * uc);
  const y = vc * height - domeDrop - edgeRoll * 0.22;

  // Deep organic cupping inward (-Z) tapering cleanly at base and tip
  const verticalArch = Math.sin(vc * Math.PI);
  const lateralCup = (1 - uc * uc * 0.88) * cupDepth * verticalArch;
  const bowlCurve = -verticalArch * cupDepth * 0.45;

  const z = -lateralCup + bowlCurve + edgeRoll;

  return { x, y, z };
}

/**
 * Evaluates a fluted Oriental Lily petal surface with raised midrib, pointed tip,
 * and graceful backward recurve.
 */
export function evaluateLilyPetalPoint(
  u: number,
  v: number,
  widthMax: number,
  height: number,
  recurve: number,
): Point3D {
  const vc = clamp01(v);
  const uc = Math.max(-1, Math.min(1, u));

  const profile = Math.sin(Math.pow(vc, 0.68) * Math.PI) * (0.22 + 0.78 * (1 - Math.pow(vc, 2.1) * 0.35));
  const x = uc * widthMax * profile;

  const ruffle = Math.sin(vc * Math.PI * 5) * 0.02 * Math.pow(Math.abs(uc), 1.4) * Math.sin(vc * Math.PI);
  const zRecurve = Math.pow(vc, 1.85) * recurve;
  const midribRidge = (1 - Math.min(1, Math.abs(uc) * 2.2)) * 0.028 * Math.sin(vc * Math.PI);
  const cup = (1 - uc * uc) * 0.05 * Math.sin(vc * Math.PI);

  const y = vc * height - Math.pow(vc, 3.0) * recurve * 0.3;
  const z = zRecurve - cup - midribRidge + ruffle;

  return { x, y, z };
}

export interface RoseLayerAngles {
  /** Outward tilt angle in radians from vertical stem axis */
  tiltRad: number;
  /** Scale multiplier as petal unfurls */
  scale: number;
}

/**
 * Computes strictly monotonic, non-intersecting sequential opening angles for a rose petal
 * at normalized whorl index (0 = innermost center spiral, 1 = outermost guard petal).
 */
export function computeRosePetalPose(
  bloomProgress: number,
  whorlRatio: number,
): RoseLayerAngles {
  const p = clamp01(bloomProgress);
  const w = clamp01(whorlRatio);

  const startDelay = (1 - w) * 0.25;
  const localP = easeInOutSine(clamp01((p - startDelay) / (1 - startDelay * 0.75)));

  // High-centered spiral heart (small inner tilt) opening gracefully to lush outer guard petals
  const closedTilt = 0.015 + Math.pow(w, 1.15) * 0.13;
  const openTilt = 0.04 + Math.pow(w, 1.12) * 0.76;

  const tiltRad = closedTilt + (openTilt - closedTilt) * localP;
  const scale = 0.74 + 0.26 * easeOutCubic(p);

  return { tiltRad, scale };
}
