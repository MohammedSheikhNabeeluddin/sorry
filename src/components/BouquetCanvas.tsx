import React from 'react';
import { BouquetMetrics, FLOWER_NOTES } from '../utils/bloomSequence';
import { LilyBloom } from './LilyBloom';
import { RoseBloom } from './RoseBloom';

interface BouquetCanvasProps {
  metrics: BouquetMetrics;
  selectedFlowerId: string | null;
  onSelectFlower: (id: string) => void;
  forgiven?: boolean;
}

const BABYS_BREATH_CLUSTERS = [
  { x: 170, y: 205, r: 3.4 },
  { x: 184, y: 196, r: 2.8 },
  { x: 176, y: 218, r: 2.5 },
  { x: 348, y: 195, r: 3.2 },
  { x: 360, y: 207, r: 2.6 },
  { x: 342, y: 216, r: 2.4 },
  { x: 256, y: 168, r: 3.0 },
  { x: 270, y: 174, r: 2.5 },
  { x: 212, y: 295, r: 2.9 },
  { x: 306, y: 298, r: 2.8 },
  { x: 258, y: 236, r: 2.7 },
  { x: 266, y: 245, r: 2.2 },
];

export const BouquetCanvas: React.FC<BouquetCanvasProps> = ({
  metrics,
  selectedFlowerId,
  onSelectFlower,
  forgiven = false,
}) => {
  const {
    stemProgress,
    foliageProgress,
    ribbonProgress,
    lilyProgresses,
    roseProgresses,
    babysBreathProgress,
    glowIntensity,
  } = metrics;

  const findNote = (id: string) => FLOWER_NOTES.find((n) => n.id === id);

  return (
    <div
      data-testid="bouquet-stage"
      data-stage={metrics.stage}
      className="relative flex items-center justify-center w-full max-w-[540px] mx-auto select-none"
    >
      {/* Ambient candlelight glow behind bouquet */}
      <div
        className="pointer-events-none absolute inset-6 rounded-full blur-3xl transition-opacity duration-700"
        style={{
          opacity: 0.25 + glowIntensity * 0.4 + (forgiven ? 0.2 : 0),
          background:
            'radial-gradient(circle at 50% 42%, rgba(232,146,162,0.34), rgba(184,41,74,0.16) 48%, transparent 74%)',
        }}
      />

      <svg
        viewBox="0 0 520 580"
        className="relative w-full h-auto max-h-[320px] sm:max-h-[420px] lg:max-h-[540px] animate-gentle-sway overflow-visible"
        role="img"
        aria-label="An animated bouquet of blooming white lilies and crimson virtual roses wrapped in silk ribbon for Nidhi"
      >
        <defs>
          <linearGradient id="paper-wrap-front" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3B252C" />
            <stop offset="55%" stopColor="#2B1A20" />
            <stop offset="100%" stopColor="#1F1217" />
          </linearGradient>
          <linearGradient id="paper-wrap-back" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#52333D" />
            <stop offset="100%" stopColor="#2D1B21" />
          </linearGradient>
          <linearGradient id="silk-ribbon" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#9C2240" />
            <stop offset="50%" stopColor="#D65272" />
            <stop offset="100%" stopColor="#8F1D39" />
          </linearGradient>
          <linearGradient id="stem-grad" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#2F4A36" />
            <stop offset="100%" stopColor="#65886B" />
          </linearGradient>
        </defs>

        {/* Back parchment wrap cone */}
        <g
          opacity={0.1 + 0.9 * stemProgress}
          transform={`translate(0, ${(1 - stemProgress) * 18})`}
        >
          <path
            d="M150,315 L260,192 L370,315 L292,508 L228,508 Z"
            fill="url(#paper-wrap-back)"
            stroke="#875866"
            strokeOpacity="0.45"
            strokeWidth="1"
          />
          <path
            d="M168,320 L260,214 L352,320"
            fill="none"
            stroke="#D9B6BE"
            strokeOpacity="0.22"
            strokeWidth="1"
          />
        </g>

        {/* Stems rising smoothly */}
        <g
          stroke="url(#stem-grad)"
          strokeLinecap="round"
          fill="none"
          opacity={stemProgress}
        >
          {[
            'M258,470 Q254,320 260,152',
            'M252,470 Q215,320 170,224',
            'M266,470 Q305,325 350,220',
            'M254,470 Q228,350 198,295',
            'M264,470 Q292,350 324,295',
            'M258,470 Q245,340 258,266',
            'M256,470 Q222,375 232,340',
            'M262,470 Q296,375 292,340',
          ].map((d, i) => (
            <path
              key={`stem-${i}`}
              d={d}
              strokeWidth={i < 3 ? 4.2 : 3.4}
              pathLength={1}
              strokeDasharray="1"
              strokeDashoffset={1 - stemProgress}
            />
          ))}
        </g>

        {/* Botanical eucalyptus & rose leaves */}
        <g opacity={foliageProgress}>
          {/* Left eucalyptus sprig */}
          <g transform={`translate(148, 285) rotate(-32) scale(${0.4 + 0.6 * foliageProgress})`}>
            <path d="M0,45 Q-8,0 0,-45" stroke="#5E7E63" strokeWidth="1.6" fill="none" />
            {[-34, -16, 4, 24].map((ly, i) => (
              <g key={`euc-l-${i}`}>
                <ellipse
                  cx={i % 2 === 0 ? -9 : 9}
                  cy={ly}
                  rx="8"
                  ry="5"
                  transform={`rotate(${i % 2 === 0 ? -24 : 24}, ${i % 2 === 0 ? -9 : 9}, ${ly})`}
                  fill="#5A7D62"
                  opacity="0.88"
                />
              </g>
            ))}
          </g>

          {/* Right eucalyptus sprig */}
          <g transform={`translate(372, 280) rotate(32) scale(${0.4 + 0.6 * foliageProgress})`}>
            <path d="M0,45 Q8,0 0,-45" stroke="#5E7E63" strokeWidth="1.6" fill="none" />
            {[-34, -16, 4, 24].map((ly, i) => (
              <g key={`euc-r-${i}`}>
                <ellipse
                  cx={i % 2 === 0 ? -9 : 9}
                  cy={ly}
                  rx="8"
                  ry="5"
                  transform={`rotate(${i % 2 === 0 ? -24 : 24}, ${i % 2 === 0 ? -9 : 9}, ${ly})`}
                  fill="#4C6E54"
                  opacity="0.88"
                />
              </g>
            ))}
          </g>

          {/* Broad dark-sage rose leaves */}
          {[
            { x: 162, y: 332, rot: -52 },
            { x: 356, y: 330, rot: 52 },
            { x: 205, y: 242, rot: -40 },
            { x: 315, y: 242, rot: 40 },
            { x: 260, y: 358, rot: -15 },
          ].map((leaf, i) => (
            <g
              key={`leaf-${i}`}
              transform={`translate(${leaf.x}, ${leaf.y}) rotate(${leaf.rot}) scale(${0.5 + 0.5 * foliageProgress})`}
            >
              <path
                d="M0,0 C-14,-14 -14,-34 0,-46 C14,-34 14,-14 0,0 Z"
                fill="#3E5C45"
                stroke="#6C8F72"
                strokeWidth="0.8"
              />
              <path d="M0,-3 L0,-38" stroke="#7BA081" strokeWidth="0.9" opacity="0.55" />
            </g>
          ))}
        </g>

        {/* Baby's breath delicate clusters */}
        <g opacity={babysBreathProgress}>
          {BABYS_BREATH_CLUSTERS.map((dot, idx) => (
            <g key={`bb-${idx}`} transform={`translate(${dot.x}, ${dot.y}) scale(${babysBreathProgress})`}>
              <circle cx="0" cy="0" r={dot.r} fill="#FFF8F3" opacity="0.92" />
              <circle cx="0" cy="0" r={dot.r * 0.45} fill="#F2D7A0" opacity="0.85" />
            </g>
          ))}
        </g>

        {/* Delicate closed buds resting on stems before each bloom opens */}
        <g opacity={Math.max(0, (stemProgress - 0.55) / 0.45)}>
          {lilyProgresses[1] < 0.25 && (
            <ellipse
              cx="172"
              cy="216"
              rx="6"
              ry="14"
              transform="rotate(-22, 172, 216)"
              fill="#EED9DF"
              opacity={1 - lilyProgresses[1] * 4}
            />
          )}
          {lilyProgresses[2] < 0.25 && (
            <ellipse
              cx="348"
              cy="212"
              rx="6"
              ry="14"
              transform="rotate(22, 348, 212)"
              fill="#EED9DF"
              opacity={1 - lilyProgresses[2] * 4}
            />
          )}
          {lilyProgresses[0] < 0.25 && (
            <ellipse
              cx="260"
              cy="146"
              rx="7"
              ry="16"
              fill="#F5E6EA"
              opacity={1 - lilyProgresses[0] * 4}
            />
          )}
          {[
            { cx: 260, cy: 264, p: roseProgresses[0], fill: '#971F3E' },
            { cx: 194, cy: 292, p: roseProgresses[1], fill: '#C86D84' },
            { cx: 326, cy: 290, p: roseProgresses[2], fill: '#A32B4C' },
            { cx: 224, cy: 338, p: roseProgresses[3], fill: '#6F142C' },
            { cx: 298, cy: 338, p: roseProgresses[4], fill: '#C86D84' },
          ].map((bud, idx) =>
            bud.p < 0.25 ? (
              <g key={`bud-${idx}`} opacity={1 - bud.p * 4}>
                <circle cx={bud.cx} cy={bud.cy} r="7.5" fill={bud.fill} />
                <path
                  d={`M${bud.cx - 5},${bud.cy + 5} L${bud.cx},${bud.cy + 12} L${bud.cx + 5},${bud.cy + 5} Z`}
                  fill="#4A6B53"
                />
              </g>
            ) : null,
          )}
        </g>

        {/* 3 Oriental Lilies (Back & Upper Crown) */}
        <LilyBloom
          id="l2"
          x={172}
          y={216}
          scale={0.96}
          tilt={-22}
          progress={lilyProgresses[1]}
          selected={selectedFlowerId === 'lily-2'}
          onSelect={() => onSelectFlower('lily-2')}
          ariaLabel={`Inspect ${findNote('lily-2')?.label}: ${findNote('lily-2')?.title}`}
        />
        <LilyBloom
          id="l3"
          x={348}
          y={212}
          scale={0.96}
          tilt={22}
          progress={lilyProgresses[2]}
          selected={selectedFlowerId === 'lily-3'}
          onSelect={() => onSelectFlower('lily-3')}
          ariaLabel={`Inspect ${findNote('lily-3')?.label}: ${findNote('lily-3')?.title}`}
        />
        <LilyBloom
          id="l1"
          x={260}
          y={146}
          scale={1.08}
          tilt={0}
          progress={lilyProgresses[0]}
          selected={selectedFlowerId === 'lily-1'}
          onSelect={() => onSelectFlower('lily-1')}
          ariaLabel={`Inspect ${findNote('lily-1')?.label}: ${findNote('lily-1')?.title}`}
        />

        {/* 5 Virtual Roses (Lush Mid & Foreground Heart) */}
        <RoseBloom
          id="r2"
          x={194}
          y={292}
          scale={0.92}
          tilt={-16}
          tone="blush"
          progress={roseProgresses[1]}
          selected={selectedFlowerId === 'rose-2'}
          onSelect={() => onSelectFlower('rose-2')}
          ariaLabel={`Inspect ${findNote('rose-2')?.label}: ${findNote('rose-2')?.title}`}
        />
        <RoseBloom
          id="r3"
          x={326}
          y={290}
          scale={0.92}
          tilt={16}
          tone="deepRose"
          progress={roseProgresses[2]}
          selected={selectedFlowerId === 'rose-3'}
          onSelect={() => onSelectFlower('rose-3')}
          ariaLabel={`Inspect ${findNote('rose-3')?.label}: ${findNote('rose-3')?.title}`}
        />
        <RoseBloom
          id="r4"
          x={224}
          y={338}
          scale={0.86}
          tilt={-10}
          tone="velvet"
          progress={roseProgresses[3]}
          selected={selectedFlowerId === 'rose-4'}
          onSelect={() => onSelectFlower('rose-4')}
          ariaLabel={`Inspect ${findNote('rose-4')?.label}: ${findNote('rose-4')?.title}`}
        />
        <RoseBloom
          id="r5"
          x={298}
          y={338}
          scale={0.86}
          tilt={10}
          tone="blush"
          progress={roseProgresses[4]}
          selected={selectedFlowerId === 'rose-5'}
          onSelect={() => onSelectFlower('rose-5')}
          ariaLabel={`Inspect ${findNote('rose-5')?.label}: ${findNote('rose-5')?.title}`}
        />
        <RoseBloom
          id="r1"
          x={260}
          y={264}
          scale={1.06}
          tilt={0}
          tone="crimson"
          progress={roseProgresses[0]}
          selected={selectedFlowerId === 'rose-1'}
          onSelect={() => onSelectFlower('rose-1')}
          ariaLabel={`Inspect ${findNote('rose-1')?.label}: ${findNote('rose-1')?.title}`}
        />

        {/* Front vellum wrap folds + silk ribbon */}
        <g
          opacity={0.1 + 0.9 * stemProgress}
          transform={`translate(0, ${(1 - stemProgress) * 18})`}
        >
          <path
            d="M150,315 L258,386 L230,516 L220,516 Z"
            fill="url(#paper-wrap-front)"
            stroke="#9E6A79"
            strokeOpacity="0.4"
            strokeWidth="1"
          />
          <path
            d="M370,315 L262,386 L290,516 L300,516 Z"
            fill="url(#paper-wrap-front)"
            stroke="#9E6A79"
            strokeOpacity="0.4"
            strokeWidth="1"
          />
          <path
            d="M214,358 L260,392 L306,358 L294,518 L226,518 Z"
            fill="#27171C"
            stroke="#875866"
            strokeOpacity="0.45"
            strokeWidth="1"
          />
        </g>

        {/* Silk Ribbon Bow */}
        <g
          transform={`translate(260, 412) scale(${0.5 + 0.5 * ribbonProgress})`}
          opacity={ribbonProgress}
        >
          {/* Ribbon band */}
          <rect
            x="-34"
            y="-7"
            width="68"
            height="14"
            rx="5"
            fill="url(#silk-ribbon)"
          />
          {/* Flowing ribbon tails */}
          <path
            d="M-6,4 C-16,28 -26,50 -36,72 L-22,68 C-14,48 -6,28 0,6 Z"
            fill="#A62646"
          />
          <path
            d="M6,4 C16,28 28,50 38,72 L24,68 C14,48 6,28 0,6 Z"
            fill="#8D1C38"
          />
          {/* Left bow loop */}
          <path
            d="M-4,0 C-26,-22 -48,-14 -44,2 C-40,16 -18,12 -4,3 Z"
            fill="url(#silk-ribbon)"
            stroke="#F29DB0"
            strokeWidth="0.6"
            strokeOpacity="0.45"
          />
          {/* Right bow loop */}
          <path
            d="M4,0 C26,-22 48,-14 44,2 C40,16 18,12 4,3 Z"
            fill="url(#silk-ribbon)"
            stroke="#F29DB0"
            strokeWidth="0.6"
            strokeOpacity="0.45"
          />
          {/* Center silk knot */}
          <rect
            x="-9"
            y="-8"
            width="18"
            height="16"
            rx="6"
            fill="#C9385B"
            stroke="#F4B2C1"
            strokeWidth="0.6"
            strokeOpacity="0.55"
          />
        </g>
      </svg>
    </div>
  );
};
