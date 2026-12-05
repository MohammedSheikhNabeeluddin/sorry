import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeRosePetalPose,
  evaluateLilyPetalPoint,
  evaluateRosePetalPoint,
} from './petalMath';

test('evaluateRosePetalPoint anchors base at origin and curves smoothly without corner spikes', () => {
  const baseCenter = evaluateRosePetalPoint(0, 0, 0.3, 0.6, 0.08, 0.08);
  assert.equal(baseCenter.x, 0);
  assert.equal(baseCenter.y, 0);

  const midEdge = evaluateRosePetalPoint(1, 0.52, 0.3, 0.6, 0.08, 0.08);
  assert.ok(midEdge.x > 0.28, 'mid-petal should reach full blade width at v=0.52');

  const tipCenter = evaluateRosePetalPoint(0, 1, 0.3, 0.6, 0.08, 0.08);
  const tipEdge = evaluateRosePetalPoint(1, 1, 0.3, 0.6, 0.08, 0.08);
  assert.ok(Math.abs(tipEdge.x) < 0.001, 'top edge should taper smoothly to zero width without sharp corners');
  assert.ok(tipCenter.z > 0, 'upper rim should curl outward (+Z) for realistic rose petal roll');
});

test('evaluateLilyPetalPoint tapers smoothly to pointed tip and recurves', () => {
  const base = evaluateLilyPetalPoint(0, 0, 0.22, 0.85, 0.3);
  assert.equal(base.x, 0);
  assert.equal(base.y, 0);

  const tipLeft = evaluateLilyPetalPoint(-1, 1, 0.22, 0.85, 0.3);
  const tipRight = evaluateLilyPetalPoint(1, 1, 0.22, 0.85, 0.3);
  assert.ok(Math.abs(tipLeft.x) < 0.02);
  assert.ok(Math.abs(tipRight.x) < 0.02);
  assert.ok(tipLeft.z > 0.2, 'lily tip should recurve gracefully');
});

test('computeRosePetalPose maintains strictly monotonic angles so whorls never clip', () => {
  for (const p of [0.2, 0.5, 0.8, 1.0]) {
    let prevTilt = -1;
    for (let w = 0; w <= 1.001; w += 0.1) {
      const pose = computeRosePetalPose(p, w);
      assert.ok(pose.tiltRad > prevTilt, `expected tilt at w=${w} > ${prevTilt}`);
      prevTilt = pose.tiltRad;
    }
  }
});
