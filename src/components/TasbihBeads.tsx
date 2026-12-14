import React, { useMemo } from 'react';
import { motion } from 'motion/react';

interface TasbihBeadsProps {
  count: number;
  target?: number | null;
  variant?: 'arc' | 'circle';
  onBeadTap?: () => void;
  centerContent?: React.ReactNode;
}

const PEARL_PALETTE = [
  {
    id: 'pink',
    light: 'var(--bead-pink-light)',
    mid: 'var(--bead-pink-mid)',
    deep: 'var(--bead-pink-deep)',
    stroke: 'var(--bead-pink-stroke)',
  },
  {
    id: 'blue',
    light: 'var(--bead-blue-light)',
    mid: 'var(--bead-blue-mid)',
    deep: 'var(--bead-blue-deep)',
    stroke: 'var(--bead-blue-stroke)',
  },
  {
    id: 'lavender',
    light: 'var(--bead-lavender-light)',
    mid: 'var(--bead-lavender-mid)',
    deep: 'var(--bead-lavender-deep)',
    stroke: 'var(--bead-lavender-stroke)',
  },
  {
    id: 'mint',
    light: 'var(--bead-mint-light)',
    mid: 'var(--bead-mint-mid)',
    deep: 'var(--bead-mint-deep)',
    stroke: 'var(--bead-mint-stroke)',
  },
  {
    id: 'peach',
    light: 'var(--bead-peach-light)',
    mid: 'var(--bead-peach-mid)',
    deep: 'var(--bead-peach-deep)',
    stroke: 'var(--bead-peach-stroke)',
  },
];

function PearlDefs({ prefix }: { prefix: string }) {
  return (
    <defs>
      {PEARL_PALETTE.map((p) => (
        <radialGradient
          key={p.id}
          id={`${prefix}-${p.id}`}
          cx="35%"
          cy="30%"
          r="68%"
          fx="32%"
          fy="28%"
        >
          <stop offset="0%" stopColor={p.light} />
          <stop offset="52%" stopColor={p.mid} />
          <stop offset="100%" stopColor={p.deep} />
        </radialGradient>
      ))}
      <radialGradient id={`${prefix}-glow`} cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="var(--tasbih-glow)" stopOpacity="0.45" />
        <stop offset="65%" stopColor="var(--tasbih-glow)" stopOpacity="0.16" />
        <stop offset="100%" stopColor="var(--tasbih-glow)" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

export function TasbihBeads({
  count,
  target = 100,
  variant = 'circle',
  onBeadTap,
  centerContent,
}: TasbihBeadsProps) {
  if (variant === 'arc') {
    // Smooth quadratic Bezier strand for Step 2 of Athkar Flow
    const p0 = { x: 16, y: 112 };
    const p1 = { x: 184, y: 174 };
    const p2 = { x: 298, y: 18 };

    const pointAt = (t: number) => ({
      x: (1 - t) * (1 - t) * p0.x + 2 * (1 - t) * t * p1.x + t * t * p2.x,
      y: (1 - t) * (1 - t) * p0.y + 2 * (1 - t) * t * p1.y + t * t * p2.y,
    });

    const visibleSlots = 17;
    // Key beads by stable identity (slotIdx - count) so each bead physically glides one slot forward along the curve!
    const activeSlot = 10;
    const activePt = pointAt(activeSlot / (visibleSlots - 1));

    const beads = useMemo(() => {
      return Array.from({ length: visibleSlots }, (_, slotIdx) => {
        const t = slotIdx / (visibleSlots - 1);
        const pt = pointAt(t);
        const beadId = slotIdx - count;
        const colorIdx = ((beadId % PEARL_PALETTE.length) + PEARL_PALETTE.length) % PEARL_PALETTE.length;
        return {
          beadId,
          slotIdx,
          x: pt.x,
          y: pt.y,
          palette: PEARL_PALETTE[colorIdx],
          isHighlighted: slotIdx === activeSlot,
        };
      });
    }, [count]);

    return (
      <div className="relative w-full select-none">
        <div className="relative mx-auto max-w-[330px]">
          {centerContent && (
            <div className="relative z-10 flex flex-col items-center justify-center pt-2 pb-1 text-center">
              {centerContent}
            </div>
          )}

          <svg
            viewBox="0 0 320 165"
            className="w-full h-auto -mt-10 cursor-pointer overflow-visible"
            onClick={onBeadTap}
            role="button"
            tabIndex={0}
            aria-label="Tap pastel tasbih beads to count"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onBeadTap?.();
              }
            }}
          >
            <PearlDefs prefix="arc" />

            {/* Silk cord */}
            <path
              d="M 16 112 Q 184 174 298 18"
              fill="none"
              stroke="var(--tasbih-cord-arc)"
              strokeWidth="3.2"
              strokeLinecap="round"
            />

            {/* Soft stationary glow right on the active cord spot */}
            <circle cx={activePt.x} cy={activePt.y} r="22" fill="url(#arc-glow)" />

            {/* Subtle tap ripple centered strictly on activePt */}
            {count > 0 && (
              <motion.circle
                key={`arc-ripple-${count}`}
                cx={activePt.x}
                cy={activePt.y}
                initial={{ r: 11, opacity: 0.75 }}
                animate={{ r: 23, opacity: 0 }}
                transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                fill="none"
                stroke="var(--tasbih-ripple)"
                strokeWidth="2"
              />
            )}

            {/* Sliding pearl beads locked strictly onto the Bezier curve */}
            {beads.map((b) => (
              <motion.circle
                key={b.beadId}
                initial={false}
                animate={{
                  cx: b.x,
                  cy: b.y,
                  r: b.isHighlighted ? 11.8 : 9.4,
                }}
                transition={{ type: 'spring', stiffness: 320, damping: 26, mass: 0.65 }}
                fill={`url(#arc-${b.palette.id})`}
                stroke={b.isHighlighted ? 'var(--tasbih-active-stroke)' : b.palette.stroke}
                strokeWidth={b.isHighlighted ? 2.4 : 1.3}
              />
            ))}

            {/* Two delicate sparkles tucked outside the active bead */}
            <path
              d={`M ${activePt.x - 17} ${activePt.y - 16} l 1.6 3.6 l 3.6 1.6 l -3.6 1.6 l -1.6 3.6 l -1.6 -3.6 l -3.6 -1.6 l 3.6 -1.6 z`}
              fill="var(--tasbih-sparkle)"
              opacity="0.75"
            />
            <path
              d={`M ${activePt.x + 17} ${activePt.y + 11} l 1.2 2.6 l 2.6 1.2 l -2.6 1.2 l -1.2 2.6 l -1.2 -2.6 l -2.6 -1.2 l 2.6 -1.2 z`}
              fill="var(--tasbih-sparkle)"
              opacity="0.7"
            />
          </svg>
        </div>
      </div>
    );
  }

  // Full circular loop centered strictly at (0, 0) so rotation glides every bead smoothly along the exact cord
  const totalBeads = 28;
  const radius = 132;
  const stepDeg = 360 / totalBeads;

  // Fixed thumb spotlight on the bottom-right of the circle (angle = 40°)
  const focusDeg = 40;
  const focusRad = (focusDeg * Math.PI) / 180;
  const focusX = Math.cos(focusRad) * radius;
  const focusY = Math.sin(focusRad) * radius;

  // Tassel attached cleanly onto the cord at bottom-left (angle = 138°)
  const tasselRad = (138 * Math.PI) / 180;
  const tasselStartX = Math.cos(tasselRad) * radius;
  const tasselStartY = Math.sin(tasselRad) * radius;

  const loopBeads = useMemo(() => {
    return Array.from({ length: totalBeads }, (_, i) => {
      // Align index 0 directly onto focusDeg (40°) so each step lands a bead squarely inside the soft halo
      const deg = focusDeg + i * stepDeg;
      const rad = (deg * Math.PI) / 180;
      const x = Math.cos(rad) * radius;
      const y = Math.sin(rad) * radius;
      const palette = PEARL_PALETTE[i % PEARL_PALETTE.length];
      return { i, x, y, palette };
    });
  }, []);

  // Progress arc around the inner hairline of the cord
  const circumference = 2 * Math.PI * radius;
  const progressRatio = target && target > 0 ? Math.min(1, count / target) : (count % 33) / 33;

  // Which bead index is currently resting in the focus spot after rotating clockwise by `count * stepDeg`
  const activeBeadIndex = ((-count % totalBeads) + totalBeads) % totalBeads;

  return (
    <div className="relative mx-auto w-full max-w-[356px] select-none">
      <svg
        viewBox="-175 -170 350 345"
        className="w-full h-auto cursor-pointer overflow-visible"
        onClick={onBeadTap}
        role="button"
        tabIndex={0}
        aria-label="Tap circular pastel tasbih beads to count"
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onBeadTap?.();
          }
        }}
      >
        <PearlDefs prefix="circle" />

        {/* Base silk cord */}
        <circle cx="0" cy="0" r={radius} fill="none" stroke="var(--tasbih-cord-circle)" strokeWidth="3.5" />

        {/* Subtle progress shimmer along the cord */}
        {count > 0 && (
          <circle
            cx="0"
            cy="0"
            r={radius}
            fill="none"
            stroke="var(--tasbih-cord-progress)"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progressRatio)}
            transform="rotate(-90)"
            style={{ transition: 'stroke-dashoffset 220ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
        )}

        {/* Attached bottom-left silk tassel & divider beads */}
        <g>
          <path
            d={`M ${tasselStartX} ${tasselStartY} Q ${tasselStartX - 20} ${tasselStartY + 24} ${tasselStartX - 42} ${tasselStartY + 46}`}
            fill="none"
            stroke="var(--tasbih-cord-tassel)"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle
            cx={tasselStartX - 11}
            cy={tasselStartY + 12}
            r="6.2"
            fill="url(#circle-pink)"
            stroke="var(--bead-pink-stroke)"
            strokeWidth="1.3"
          />
          <circle
            cx={tasselStartX - 24}
            cy={tasselStartY + 26}
            r="5.6"
            fill="url(#circle-peach)"
            stroke="var(--bead-peach-stroke)"
            strokeWidth="1.3"
          />
          <circle
            cx={tasselStartX - 36}
            cy={tasselStartY + 39}
            r="5.2"
            fill="url(#circle-blue)"
            stroke="var(--bead-blue-stroke)"
            strokeWidth="1.3"
          />
        </g>

        {/* Soft halo strictly locked on the active bottom-right cord position */}
        <circle cx={focusX} cy={focusY} r="23" fill="url(#circle-glow)" />

        {/* Crisp tap ripple emanating from the active bead position on the cord */}
        {count > 0 && (
          <motion.circle
            key={`circle-ripple-${count}`}
            cx={focusX}
            cy={focusY}
            initial={{ r: 12, opacity: 0.8 }}
            animate={{ r: 25, opacity: 0 }}
            transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
            fill="none"
            stroke="var(--tasbih-ripple)"
            strokeWidth="2.2"
          />
        )}

        {/* Entire pearl strand glides smoothly around (0, 0) on every tap */}
        <motion.g
          animate={{ rotate: count * stepDeg }}
          transition={{ type: 'spring', stiffness: 270, damping: 24, mass: 0.7 }}
        >
          {loopBeads.map((b) => {
            const isAtFocus = b.i === activeBeadIndex;
            return (
              <circle
                key={b.i}
                cx={b.x}
                cy={b.y}
                r={isAtFocus ? 12.2 : 10}
                fill={`url(#circle-${b.palette.id})`}
                stroke={isAtFocus ? 'var(--tasbih-active-stroke)' : b.palette.stroke}
                strokeWidth={isAtFocus ? 2.6 : 1.3}
                style={{ transition: 'r 180ms ease, stroke-width 180ms ease' }}
              />
            );
          })}
        </motion.g>

        {/* Delicate outer ring around the active pearl on the cord */}
        <circle
          cx={focusX}
          cy={focusY}
          r="14.5"
          fill="none"
          stroke="var(--tasbih-active-ring)"
          strokeWidth="1.6"
          opacity="0.7"
        />

        {/* Subtle 4-point sparkles positioned outside the active bead */}
        <path
          d={`M ${focusX + 20} ${focusY + 12} l 1.5 3.4 l 3.4 1.5 l -3.4 1.5 l -1.5 3.4 l -1.5 -3.4 l -3.4 -1.5 l 3.4 -1.5 z`}
          fill="var(--tasbih-sparkle)"
          opacity="0.75"
        />
        <path
          d={`M ${focusX + 24} ${focusY - 12} l 1.1 2.4 l 2.4 1.1 l -2.4 1.1 l -1.1 2.4 l -1.1 -2.4 l -2.4 -1.1 l 2.4 -1.1 z`}
          fill="var(--tasbih-sparkle)"
          opacity="0.6"
        />
      </svg>

      {/* Center counter overlay safely inside the bead loop */}
      {centerContent && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-14 text-center">
          <div className="pointer-events-auto">{centerContent}</div>
        </div>
      )}
    </div>
  );
}
