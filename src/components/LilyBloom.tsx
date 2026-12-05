import React from 'react';
import { clamp01 } from '../utils/bloomSequence';

interface LilyBloomProps {
  id: string;
  x: number;
  y: number;
  scale?: number;
  tilt?: number;
  progress: number;
  selected?: boolean;
  onSelect?: () => void;
  ariaLabel: string;
}

const OUTER_ANGLES = [-122, 0, 122];
const INNER_ANGLES = [-60, 60, 180];
const STAMEN_ANGLES = [-75, -35, 0, 35, 75, 180];

export const LilyBloom: React.FC<LilyBloomProps> = ({
  id,
  x,
  y,
  scale = 1,
  tilt = 0,
  progress,
  selected = false,
  onSelect,
  ariaLabel,
}) => {
  const p = clamp01(progress);
  const visibility = Math.min(1, p * 4);
  const outerOpen = Math.pow(p, 0.85);
  const innerOpen = clamp01((p - 0.14) / 0.86);
  const stamenOpen = clamp01((p - 0.35) / 0.65);

  const gradId = `lily-petal-${id}`;
  const innerGradId = `lily-inner-${id}`;

  return (
    <g
      transform={`translate(${x}, ${y}) rotate(${tilt}) scale(${scale * (0.42 + 0.58 * p)})`}
      opacity={visibility}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#DCE6C8" />
          <stop offset="18%" stopColor="#F8DCE4" />
          <stop offset="52%" stopColor="#FFF8F4" />
          <stop offset="100%" stopColor="#FFFFFF" />
        </linearGradient>
        <linearGradient id={innerGradId} x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#E6D5B8" />
          <stop offset="22%" stopColor="#F5C7D4" />
          <stop offset="58%" stopColor="#FFF5F0" />
          <stop offset="100%" stopColor="#FFFFFF" />
        </linearGradient>
      </defs>

      {selected && (
        <circle
          cx="0"
          cy="0"
          r="56"
          fill="none"
          stroke="#E8B4BE"
          strokeWidth="1.5"
          strokeDasharray="4 4"
          opacity="0.85"
        />
      )}

      {/* Outer 3 petals */}
      {OUTER_ANGLES.map((angle, idx) => {
        const foldOffset = (1 - outerOpen) * (angle < 0 ? 96 : angle > 0 ? -96 : 0);
        const currentAngle = angle + foldOffset;
        const lengthScale = 0.52 + 0.48 * outerOpen;
        const widthScale = 0.55 + 0.45 * outerOpen;
        return (
          <g
            key={`outer-${idx}`}
            transform={`rotate(${currentAngle}) scale(${widthScale}, ${lengthScale})`}
          >
            <path
              d="M0,4 C-16,-14 -20,-48 0,-66 C20,-48 16,-14 0,4 Z"
              fill={`url(#${gradId})`}
              stroke="#EAD7DC"
              strokeWidth="0.7"
            />
            <path
              d="M0,0 C-1,-20 -1,-42 0,-58"
              stroke="#E99FB2"
              strokeWidth="1.15"
              strokeLinecap="round"
              fill="none"
              opacity={0.45 + 0.4 * outerOpen}
            />
            {/* Delicate botanical freckles near throat */}
            <g fill="#B84A67" opacity={0.45 * outerOpen}>
              <circle cx="-4" cy="-16" r="0.9" />
              <circle cx="3" cy="-21" r="0.85" />
              <circle cx="-2" cy="-26" r="0.75" />
              <circle cx="4" cy="-14" r="0.7" />
            </g>
          </g>
        );
      })}

      {/* Inner 3 petals */}
      {INNER_ANGLES.map((angle, idx) => {
        const currentAngle = angle * (0.25 + 0.75 * innerOpen);
        const lengthScale = 0.42 + 0.58 * innerOpen;
        const widthScale = 0.45 + 0.55 * innerOpen;
        return (
          <g
            key={`inner-${idx}`}
            transform={`rotate(${currentAngle}) scale(${widthScale}, ${lengthScale})`}
          >
            <path
              d="M0,3 C-18,-16 -22,-46 0,-62 C22,-46 18,-16 0,3 Z"
              fill={`url(#${innerGradId})`}
              stroke="#F3DDE3"
              strokeWidth="0.75"
            />
            <path
              d="M0,-2 C0,-22 0,-40 0,-55"
              stroke="#E2879F"
              strokeWidth="1.25"
              strokeLinecap="round"
              fill="none"
              opacity={0.55 * innerOpen}
            />
            <g fill="#B84A67" opacity={0.5 * innerOpen}>
              <circle cx="-4.5" cy="-14" r="0.95" />
              <circle cx="4" cy="-19" r="0.85" />
              <circle cx="-1.5" cy="-24" r="0.8" />
            </g>
          </g>
        );
      })}

      {/* Soft lime-ivory floral heart */}
      <circle cx="0" cy="0" r={4.5 * (0.4 + 0.6 * outerOpen)} fill="#D4DFB4" opacity="0.9" />

      {/* Stamens & Golden Pollen Anthers */}
      <g opacity={stamenOpen}>
        {STAMEN_ANGLES.map((angle, idx) => {
          const reach = 18 + (idx % 2) * 5;
          const curve = idx % 2 === 0 ? 5 : -5;
          return (
            <g key={`stamen-${idx}`} transform={`rotate(${angle})`}>
              <path
                d={`M0,0 Q${curve},-${reach * 0.55} 0,-${reach * stamenOpen}`}
                stroke="#E5EDD0"
                strokeWidth="1.15"
                fill="none"
                strokeLinecap="round"
              />
              <ellipse
                cx="0"
                cy={-reach * stamenOpen}
                rx="3.1"
                ry="1.5"
                transform={`rotate(24, 0, ${-reach * stamenOpen})`}
                fill="#D99B38"
              />
            </g>
          );
        })}
        <circle cx="0" cy="-2" r="2.2" fill="#9CB376" />
      </g>

      {/* Accessible hit target when bloom is visible */}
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
          <circle cx="0" cy="0" r="52" fill="transparent" />
        </g>
      )}
    </g>
  );
};
