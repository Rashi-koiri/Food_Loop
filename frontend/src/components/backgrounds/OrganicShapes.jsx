/**
 * Smooth organic curved SVG waves and connecting arcs.
 * Always pointer-events-none.
 */
export default function OrganicShapes({ variant = 'wave-bottom', fill = '#F7F5EC', className = '' }) {
  if (variant === 'journey-arcs') {
    return (
      <svg
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
        viewBox="0 0 1200 400"
        preserveAspectRatio="none"
        fill="none"
      >
        <path
          d="M0 240 Q 300 120 600 220 T 1200 180"
          stroke="rgba(46, 118, 80, 0.14)"
          strokeWidth="2"
          strokeDasharray="8 8"
        />
        <path
          d="M0 280 Q 350 360 700 260 T 1200 300"
          stroke="rgba(138, 191, 105, 0.22)"
          strokeWidth="1.5"
        />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1440 90"
      preserveAspectRatio="none"
      className={`pointer-events-none block h-10 w-full sm:h-14 ${className}`}
    >
      <path
        d="M0,32 C280,86 580,0 920,44 C1180,76 1340,36 1440,18 L1440,90 L0,90 Z"
        fill={fill}
      />
    </svg>
  );
}
