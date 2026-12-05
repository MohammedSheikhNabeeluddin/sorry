import React from 'react';

interface FloatingPetalsProps {
  active: boolean;
  celebration?: boolean;
}

const PETALS = [
  { left: '8%', duration: '13s', delay: '0s', drift: '48px', spin: '210deg', color: '#D65272', size: 14 },
  { left: '19%', duration: '15s', delay: '2.2s', drift: '-36px', spin: '-190deg', color: '#FAF2EC', size: 12 },
  { left: '31%', duration: '12s', delay: '4.1s', drift: '54px', spin: '240deg', color: '#E892A2', size: 15 },
  { left: '44%', duration: '16s', delay: '1.3s', drift: '-42px', spin: '180deg', color: '#B8294A', size: 13 },
  { left: '58%', duration: '14s', delay: '3.5s', drift: '38px', spin: '-220deg', color: '#FAF2EC', size: 11 },
  { left: '72%', duration: '11s', delay: '0.8s', drift: '-48px', spin: '260deg', color: '#E892A2', size: 14 },
  { left: '84%', duration: '15s', delay: '2.9s', drift: '30px', spin: '-170deg', color: '#C74365', size: 13 },
  { left: '92%', duration: '13s', delay: '5.2s', drift: '-32px', spin: '200deg', color: '#F3B7C5', size: 12 },
];

export const FloatingPetals: React.FC<FloatingPetalsProps> = ({ active, celebration = false }) => {
  if (!active) return null;

  const visiblePetals = celebration ? PETALS : PETALS.slice(0, 5);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
    >
      {visiblePetals.map((petal, idx) => (
        <div
          key={idx}
          className="animate-petal-fall absolute -top-6"
          style={
            {
              left: petal.left,
              '--fall-duration': celebration ? `${parseFloat(petal.duration) * 0.72}s` : petal.duration,
              '--fall-delay': petal.delay,
              '--drift-x': petal.drift,
              '--spin-deg': petal.spin,
            } as React.CSSProperties
          }
        >
          <svg
            width={petal.size}
            height={petal.size * 1.25}
            viewBox="0 0 20 25"
            className="opacity-75"
          >
            <path
              d="M10,0 C17,6 19,16 10,24 C1,16 3,6 10,0 Z"
              fill={petal.color}
            />
          </svg>
        </div>
      ))}
    </div>
  );
};
