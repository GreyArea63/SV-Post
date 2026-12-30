import { memo, useMemo } from 'react';

// ============================================================
// ИКОНКА СНЕЖИНКИ (SVG, 6 лучей, как на референсе)
// ============================================================
export const SnowflakeIcon = memo(({
  size = 16,
  className = '',
}: {
  size?: number;
  className?: string;
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="sf-grad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#f2f9ff" />
        <stop offset="50%" stopColor="#cfe6ff" />
        <stop offset="100%" stopColor="#a9c9ee" />
      </linearGradient>
      <filter id="sf-shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="1.5" stdDeviation="2" floodColor="#0b1a2e" floodOpacity="0.55" />
      </filter>
    </defs>

    {/* 6 лучей: каждый луч — вертикальная "ветка" с двумя отростками */}
    <g
      stroke="url(#sf-grad)"
      strokeWidth="4.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      filter="url(#sf-shadow)"
    >
      {/* вертикальный луч (12 → 6 часов) */}
      <line x1="32" y1="6" x2="32" y2="58" />
      {/* 2 и 8 часов */}
      <line x1="9.5" y1="19" x2="54.5" y2="45" />
      {/* 10 и 4 часов */}
      <line x1="54.5" y1="19" x2="9.5" y2="45" />

      {/* отростки на вертикальном луче */}
      <polyline points="25,15 32,22 39,15" />
      <polyline points="25,49 32,42 39,49" />

      {/* отростки на луче 2–8 */}
      <polyline points="15,26 21,25 20,19" />
      <polyline points="49,38 43,39 44,45" />

      {/* отростки на луче 10–4 */}
      <polyline points="49,26 43,25 44,19" />
      <polyline points="15,38 21,39 20,45" />
    </g>
  </svg>
));

SnowflakeIcon.displayName = 'SnowflakeIcon';

// ============================================================
// СЛОЙ СНЕГОПАДА
// ============================================================
interface SnowfallProps {
  count?: number;
  enabled?: boolean;
  zIndex?: number;
  color?: string;
  speed?: number;
}

interface Flake {
  left: number;
  size: number;
  duration: number;
  delay: number;
  drift: number;
  opacity: number;
}

const Snowfall = memo(({
  count = 60,
  enabled = true,
  zIndex = 100,
  color = '#ffffff',
  speed = 1,
}: SnowfallProps) => {
  const flakes = useMemo<Flake[]>(() => {
    const arr: Flake[] = [];
    for (let i = 0; i < count; i++) {
      arr.push({
        left: Math.random() * 100,
        size: 1 + Math.random() * 4,
        duration: (8 + Math.random() * 12) / speed,
        delay: -Math.random() * 20,
        drift: (Math.random() - 0.5) * 80,
        opacity: 0.35 + Math.random() * 0.55,
      });
    }
    return arr;
  }, [count, speed]);

  if (!enabled) return null;

  return (
    <div aria-hidden="true" className="snowfall-layer" style={{ zIndex }}>
      {flakes.map((f, i) => (
        <span
          key={i}
          className="snowflake"
          style={{
            left: `${f.left}%`,
            width: `${f.size}px`,
            height: `${f.size}px`,
            opacity: f.opacity,
            backgroundColor: color,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            // @ts-ignore
            '--snow-drift': `${f.drift}px`,
          }}
        />
      ))}
    </div>
  );
});

Snowfall.displayName = 'Snowfall';

export default Snowfall;