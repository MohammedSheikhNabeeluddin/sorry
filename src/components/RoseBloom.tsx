import React from 'react';
import { clamp01 } from '../utils/bloomSequence';

export type RoseTone = 'crimson' | 'blush' | 'velvet' | 'deepRose';

interface RoseBloomProps {
  id: string;
  x: number;
  y: number;
  scale?: number;
  tilt?: number;
  tone?: RoseTone;
  progress: number;
  selected?: boolean;
  onSelect?: () => void;
  ariaLabel: string;
}

const TONE_MAP: Record<
  RoseTone,
  { outer: string; mid: string; inner: string; heart: string; edge: string }
> = {
  crimson: {
    outer: '#8C1D3A',
    mid: '#B2274A',
    inner: '#D44264',
    heart: '#590E23',
    edge: '#EDA2B3',
  },
  blush: {
    outer: '#C86D84',
    mid: '#E28FA3',
    inner: '#F3B7C5',
    heart: '#9E3E58',
    edge: '#FFE3EA',
  },
  velvet: {
    outer: '#6F142C',
    mid: '#971F3E',
    inner: '#BF3557',
    heart: '#460818',
    edge: '#DF8097',
  },
  deepRose: {
    outer: '#A32B4C',
    mid: '#C74365',
    inner: '#E56C89',
    heart: '#6A142C',
    edge: '#F7BBC8',
  },
};

export const RoseBloom: React.FC<RoseBloomProps> = ({
  id,
  x,
  y,
  scale = 1,
  tilt = 0,
  tone = 'crimson',
  progress,
  selected = false,
  onSelect,
  ariaLabel,
}) => {
  const p = clamp01(progress);
  const colors = TONE_MAP[tone];
  const visibility = Math.min(1, p * 4.5);

  const outerOpen = clamp01(p / 0.72);
  const midOpen = clamp01((p - 0.16) / 0.72);
  const innerOpen = clamp01((p - 0.34) / 0.66);

  const outerGrad = `rose-outer-${id}`;
  const midGrad = `rose-mid-${id}`;
  const innerGrad = `rose-inner-${id}`;

  return (
    <g
      transform={`translate(${x}, ${y}) rotate(${tilt}) scale(${scale * (0.38 + 0.62 * p)})`}
      opacity={visibility}
    >
      <defs>
        <radialGradient id={outerGrad} cx="50%" cy="40%" r="65%">
          <stop offset="0%" stopColor={colors.mid} />
          <stop offset="72%" stopColor={colors.outer} />
          <stop offset="100%" stopColor={colors.edge} stopOpacity="0.9" />
        </radialGradient>
        <radialGradient id={midGrad} cx="50%" cy="35%" r="65%">
          <stop offset="0%" stopColor={colors.inner} />
          <stop offset="80%" stopColor={colors.mid} />
          <stop offset="100%" stopColor={colors.edge} stopOpacity="0.95" />
        </radialGradient>
        <radialGradient id={innerGrad} cx="50%" cy="45%" r="60%">
          <stop offset="0%" stopColor={colors.heart} />
          <stop offset="60%" stopColor={colors.mid} />
          <stop offset="100%" stopColor={colors.inner} />
        </radialGradient>
      </defs>

      {selected && (
        <circle
          cx="0"
          cy="0"
          r="46"
          fill="none"
          stroke="#F3B7C5"
          strokeWidth="1.5"
          strokeDasharray="4 4"
          opacity="0.9"
        />
      )}

      {/* Calyx sepals behind bloom */}
      {[0, 72, 144, 216, 288].map((deg, idx) => (
        <path
          key={`calyx-${idx}`}
          transform={`rotate(${deg}) scale(${0.6 + 0.4 * outerOpen})`}
          d="M0,0 C-5,-18 -4,-30 0,-38 C4,-30 5,-18 0,0 Z"
          fill="#3E5C45"
          opacity="0.88"
        />
      ))}

      {/* Layer 1: 5 Outer cupped guard petals */}
      {[0, 72, 144, 216, 288].map((deg, idx) => {
        const spread = 10 + 14 * outerOpen;
        const petalScale = 0.52 + 0.48 * outerOpen;
        return (
          <g
            key={`outer-${idx}`}
            transform={`rotate(${deg + (1 - outerOpen) * 18}) translate(0, -${spread}) scale(${petalScale})`}
          >
            <path
              d="M0,18 C-24,14 -30,-16 -12,-24 C-3,-28 3,-28 12,-24 C30,-16 24,14 0,18 Z"
              fill={`url(#${outerGrad})`}
              stroke={colors.edge}
              strokeWidth="0.55"
              strokeOpacity="0.45"
            />
          </g>
        );
      })}

      {/* Layer 2: 5 Mid-layer velvet petals */}
      {[36, 108, 180, 252, 324].map((deg, idx) => {
        const spread = 6 + 9.5 * midOpen;
        const petalScale = 0.46 + 0.54 * midOpen;
        return (
          <g
            key={`mid-${idx}`}
            transform={`rotate(${deg - (1 - midOpen) * 16}) translate(0, -${spread}) scale(${petalScale})`}
          >
            <path
              d="M0,15 C-19,12 -23,-12 -9,-19 C-2,-22 2,-22 9,-19 C23,-12 19,12 0,15 Z"
              fill={`url(#${midGrad})`}
              stroke={colors.edge}
              strokeWidth="0.5"
              strokeOpacity="0.5"
            />
          </g>
        );
      })}

      {/* Layer 3: 4 Inner cupped petals */}
      {[18, 108, 198, 288].map((deg, idx) => {
        const spread = 3 + 5 * innerOpen;
        const petalScale = 0.45 + 0.55 * innerOpen;
        return (
          <g
            key={`inner-${idx}`}
            transform={`rotate(${deg + (1 - innerOpen) * 14}) translate(0, -${spread}) scale(${petalScale})`}
          >
            <path
              d="M0,12 C-14,9 -16,-9 -6,-14 C0,-17 0,-17 6,-14 C16,-9 14,9 0,12 Z"
              fill={`url(#${innerGrad})`}
              stroke={colors.edge}
              strokeWidth="0.5"
              strokeOpacity="0.55"
            />
          </g>
        );
      })}

      {/* Tight spiral rose heart */}
      <g transform={`scale(${0.6 + 0.4 * innerOpen})`}>
        <circle cx="0" cy="0" r="10.5" fill={colors.heart} />
        <path
          d="M0,-6 C5,-6 7,-1 4,3 C1,6 -5,5 -6,0 C-7,-5 -1,-9 5,-7"
          fill="none"
          stroke={colors.edge}
          strokeWidth="1.15"
          strokeLinecap="round"
          opacity="0.72"
        />
        <path
          d="M-2,-2 C1,-3 3,0 1,2 C-1,3 -3,1 -2,-1"
          fill="none"
          stroke={colors.edge}
          strokeWidth="1"
          strokeLinecap="round"
          opacity="0.8"
        />
      </g>

      {onSelect && p > 0.35 && (
        <g
          role="button"
          tabIndex={0}
          aria-label={ariaLabel}
          onClick={onSelect}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelect();
            }
          }}
          className="cursor-pointer focus:outline-none"
        >
          <circle cx="0" cy="0" r="40" fill="transparent" />
        </g>
      )}
    </g>
  );
};
