export type SequenceStageId = 'stems' | 'lilies' | 'roses' | 'apology';
export type ViewMode = SequenceStageId | 'letter';

export interface SequenceChapter {
  id: SequenceStageId;
  stepNumber: string;
  label: string;
  kicker: string;
  headline: string;
  subline: string;
  range: [number, number];
  targetProgress: number;
}

export interface FlowerNote {
  id: string;
  kind: 'lily' | 'rose';
  label: string;
  endearment: string;
  title: string;
  message: string;
}

export interface BouquetMetrics {
  stage: SequenceStageId;
  stemProgress: number;
  foliageProgress: number;
  ribbonProgress: number;
  lilyProgresses: [number, number, number];
  roseProgresses: [number, number, number, number, number];
  babysBreathProgress: number;
  glowIntensity: number;
  floatingPetalsActive: boolean;
}

export const TOTAL_BLOOM_DURATION_MS = 8500;

export const SEQUENCE_CHAPTERS: SequenceChapter[] = [
  {
    id: 'stems',
    stepNumber: '01',
    label: 'Stems',
    kicker: 'For Nidhi',
    headline: 'Before a single petal opens...',
    subline:
      'Every quiet stem here is gathered slowly for you—because you deserve patience, gentleness, and all my heart.',
    range: [0, 0.18],
    targetProgress: 0.16,
  },
  {
    id: 'lilies',
    stepNumber: '02',
    label: 'Lilies',
    kicker: 'Meri pyari wifeeyeyyy jii',
    headline: 'White lilies for your pure heart',
    subline:
      'Just as these lilies unfurl slowly without rushing, I want to be softer, calmer, and worthy of the trust you always give me.',
    range: [0.18, 0.48],
    targetProgress: 0.45,
  },
  {
    id: 'roses',
    stepNumber: '03',
    label: 'Roses',
    kicker: 'mere bacheee · myy babyyy · love of my life',
    headline: 'Virtual roses blooming just for you',
    subline:
      'Each petal opens to say how deeply I adore you—and how foolish I was to ever let doubt stand between us.',
    range: [0.48, 0.78],
    targetProgress: 0.75,
  },
  {
    id: 'apology',
    stepNumber: '04',
    label: 'I Am Sorry',
    kicker: 'To my forever, Nidhi',
    headline: 'I am sorry, my love.',
    subline:
      'I am truly sorry for doubting you. You are my peace, my safe place, and the love of my life—never someone I should ever question.',
    range: [0.78, 1.0],
    targetProgress: 1.0,
  },
];

export const FLOWER_NOTES: FlowerNote[] = [
  {
    id: 'lily-1',
    kind: 'lily',
    label: 'Center Lily',
    endearment: 'Nidhi',
    title: 'A Promise of Unshakable Trust',
    message:
      'You never gave me a reason to doubt you, Nidhi. Moving forward, I choose trust before overthinking—every single time.',
  },
  {
    id: 'lily-2',
    kind: 'lily',
    label: 'Left Lily',
    endearment: 'Meri pyari wifeeyeyyy jii',
    title: 'My Gentle Safe Harbor',
    message:
      'Meri pyari wifeeyeyyy jii, your honesty and warmth mean the world to me. I never want my insecurities to hurt your heart again.',
  },
  {
    id: 'lily-3',
    kind: 'lily',
    label: 'Right Lily',
    endearment: 'love of my life',
    title: 'Softness Over Doubt',
    message:
      'Whenever fear tries to whisper to me, I will look at you—the love of my life—and remember how lucky I am to be yours.',
  },
  {
    id: 'rose-1',
    kind: 'rose',
    label: 'Heart Rose',
    endearment: 'I am sorry my love',
    title: 'From the Bottom of My Heart',
    message:
      'I am sorry my love. Hurting you with doubt is my deepest regret, and earning back your brightest smile is my only wish.',
  },
  {
    id: 'rose-2',
    kind: 'rose',
    label: 'Blush Rose',
    endearment: 'mere bacheee',
    title: 'Always Taking Care of You',
    message:
      'Mere bacheee, you deserve to feel cherished, protected, and believed without ever having to defend your pure intentions.',
  },
  {
    id: 'rose-3',
    kind: 'rose',
    label: 'Velvet Rose',
    endearment: 'myy babyyy',
    title: 'My Favorite Soul',
    message:
      'Myy babyyy, no matter how busy or messy a day gets, you are the first person my heart runs to and the only one I want.',
  },
  {
    id: 'rose-4',
    kind: 'rose',
    label: 'Crimson Rose',
    endearment: 'Meri pyari wifeeyeyyy jii',
    title: 'Choosing You Forever',
    message:
      'Even in my imperfect moments, my love for you has never wavered. I will love you wiser, kinder, and deeper every day.',
  },
  {
    id: 'rose-5',
    kind: 'rose',
    label: 'Morning Rose',
    endearment: 'Nidhi',
    title: 'A Fresh Beginning Together',
    message:
      'Let these virtual roses stay open for you, Nidhi—a quiet reminder that my arms, my heart, and my trust are always yours.',
  },
];

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

export function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

export function easeInOutSine(t: number): number {
  const x = clamp01(t);
  return -(Math.cos(Math.PI * x) - 1) / 2;
}

export function subProgress(globalProgress: number, start: number, end: number): number {
  if (end <= start) return globalProgress >= end ? 1 : 0;
  const raw = (clamp01(globalProgress) - start) / (end - start);
  return easeInOutSine(clamp01(raw));
}

export function staggeredItemProgress(
  sectionProgress: number,
  index: number,
  total: number,
  overlap = 0.45,
): number {
  if (total <= 1) return clamp01(sectionProgress);
  const clamped = clamp01(sectionProgress);
  const span = 1 / (1 + (total - 1) * (1 - overlap));
  const start = index * span * (1 - overlap);
  const end = start + span;
  return easeOutCubic((clamped - start) / (end - start));
}

export function getStageForProgress(progress: number): SequenceStageId {
  const p = clamp01(progress);
  if (p < 0.18) return 'stems';
  if (p < 0.48) return 'lilies';
  if (p < 0.78) return 'roses';
  return 'apology';
}

export function getTargetProgressForStage(stage: SequenceStageId): number {
  const found = SEQUENCE_CHAPTERS.find((chapter) => chapter.id === stage);
  return found ? found.targetProgress : 1;
}

export function computeBouquetMetrics(progress: number): BouquetMetrics {
  const p = clamp01(progress);
  const stemProgress = subProgress(p, 0.0, 0.16);
  const foliageProgress = subProgress(p, 0.06, 0.22);
  const ribbonProgress = subProgress(p, 0.08, 0.2);

  const lilySection = subProgress(p, 0.17, 0.5);
  const lilyProgresses: [number, number, number] = [
    staggeredItemProgress(lilySection, 0, 3, 0.45),
    staggeredItemProgress(lilySection, 1, 3, 0.45),
    staggeredItemProgress(lilySection, 2, 3, 0.45),
  ];

  const roseSection = subProgress(p, 0.46, 0.8);
  const roseProgresses: [number, number, number, number, number] = [
    staggeredItemProgress(roseSection, 0, 5, 0.55),
    staggeredItemProgress(roseSection, 1, 5, 0.55),
    staggeredItemProgress(roseSection, 2, 5, 0.55),
    staggeredItemProgress(roseSection, 3, 5, 0.55),
    staggeredItemProgress(roseSection, 4, 5, 0.55),
  ];

  const babysBreathProgress = subProgress(p, 0.68, 0.9);
  const glowIntensity = subProgress(p, 0.75, 1.0);
  const floatingPetalsActive = p >= 0.72;

  return {
    stage: getStageForProgress(p),
    stemProgress,
    foliageProgress,
    ribbonProgress,
    lilyProgresses,
    roseProgresses,
    babysBreathProgress,
    glowIntensity,
    floatingPetalsActive,
  };
}
