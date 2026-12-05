import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FLOWER_NOTES,
  SEQUENCE_CHAPTERS,
  clamp01,
  computeBouquetMetrics,
  getStageForProgress,
  getTargetProgressForStage,
  staggeredItemProgress,
  subProgress,
} from './bloomSequence';

test('clamp01 bounds values cleanly between 0 and 1', () => {
  assert.equal(clamp01(-0.4), 0);
  assert.equal(clamp01(0.5), 0.5);
  assert.equal(clamp01(1.8), 1);
  assert.equal(clamp01(Number.NaN), 0);
});

test('getStageForProgress follows the requested sequence order', () => {
  assert.equal(getStageForProgress(0), 'stems');
  assert.equal(getStageForProgress(0.17), 'stems');
  assert.equal(getStageForProgress(0.18), 'lilies');
  assert.equal(getStageForProgress(0.47), 'lilies');
  assert.equal(getStageForProgress(0.48), 'roses');
  assert.equal(getStageForProgress(0.77), 'roses');
  assert.equal(getStageForProgress(0.78), 'apology');
  assert.equal(getStageForProgress(1), 'apology');
});

test('staggeredItemProgress blooms earlier flowers before later ones', () => {
  const first = staggeredItemProgress(0.45, 0, 3, 0.45);
  const second = staggeredItemProgress(0.45, 1, 3, 0.45);
  const third = staggeredItemProgress(0.45, 2, 3, 0.45);

  assert.ok(first > second, `expected lily 0 (${first}) > lily 1 (${second})`);
  assert.ok(second >= third, `expected lily 1 (${second}) >= lily 2 (${third})`);
  assert.equal(staggeredItemProgress(1, 2, 3, 0.45), 1);
});

test('computeBouquetMetrics sequences stems -> lilies -> roses -> apology', () => {
  const early = computeBouquetMetrics(0.12);
  assert.ok(early.stemProgress > 0.5);
  assert.equal(early.lilyProgresses[0], 0);
  assert.equal(early.roseProgresses[0], 0);
  assert.equal(early.floatingPetalsActive, false);

  const lilyPhase = computeBouquetMetrics(0.36);
  assert.equal(lilyPhase.stage, 'lilies');
  assert.ok(lilyPhase.lilyProgresses[0] > 0.5);
  assert.equal(lilyPhase.roseProgresses[0], 0);

  const rosePhase = computeBouquetMetrics(0.65);
  assert.equal(rosePhase.stage, 'roses');
  assert.equal(rosePhase.lilyProgresses[2], 1);
  assert.ok(rosePhase.roseProgresses[0] > 0.5);

  const fullBloom = computeBouquetMetrics(1);
  assert.equal(fullBloom.stage, 'apology');
  assert.deepEqual(fullBloom.lilyProgresses, [1, 1, 1]);
  assert.deepEqual(fullBloom.roseProgresses, [1, 1, 1, 1, 1]);
  assert.equal(fullBloom.babysBreathProgress, 1);
  assert.equal(fullBloom.floatingPetalsActive, true);
});

test('stage jump targets resolve inside or at the showcase end of each chapter', () => {
  for (const chapter of SEQUENCE_CHAPTERS) {
    const target = getTargetProgressForStage(chapter.id);
    assert.equal(getStageForProgress(target), chapter.id);
  }
});

test('subProgress handles inverted bounds safely', () => {
  assert.equal(subProgress(0.5, 0.5, 0.5), 1);
  assert.equal(subProgress(0.2, 0.5, 0.5), 0);
});

test('all requested pet names and apology phrases exist across chapters and flower notes', () => {
  const combinedText = [
    ...SEQUENCE_CHAPTERS.map((c) => `${c.kicker} ${c.headline} ${c.subline}`),
    ...FLOWER_NOTES.map((n) => `${n.endearment} ${n.title} ${n.message}`),
  ]
    .join(' ')
    .toLowerCase();

  for (const phrase of [
    'nidhi',
    'meri pyari wifeeyeyyy jii',
    'mere bacheee',
    'myy babyyy',
    'love of my life',
    'i am sorry',
  ]) {
    assert.ok(combinedText.includes(phrase), `missing expected phrase: ${phrase}`);
  }
});
