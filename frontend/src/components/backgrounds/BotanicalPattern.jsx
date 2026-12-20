/**
 * Lightweight SVG botanical silhouettes and nature-meets-tech node motifs.
 * Always pointer-events-none.
 */
export default function BotanicalPattern({
  variant = 'leaves',
  tone = 'dark',
  className = '',
}) {
  const strokeColor = tone === 'light' ? 'rgba(255,255,255,0.10)' : 'rgba(22,75,53,0.06)';
  const fillColor = tone === 'light' ? 'rgba(138,191,105,0.08)' : 'rgba(138,191,105,0.10)';

  if (variant === 'nodes') {
    return (
      <svg
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
        preserveAspectRatio="none"
        viewBox="0 0 800 400"
        fill="none"
      >
        <path
          d="M40 320 C 180 220, 260 280, 400 180 C 540 80, 640 160, 760 70"
          stroke={strokeColor}
          strokeWidth="1.5"
          strokeDasharray="6 6"
        />
        <path
          d="M80 90 C 220 140, 320 60, 480 140 C 600 200, 680 130, 770 220"
          stroke={strokeColor}
          strokeWidth="1.2"
        />
        {[
          [180, 245],
          [400, 180],
          [620, 145],
          [280, 110],
          [510, 155],
        ].map(([cx, cy], i) => (
          <g key={i}>
            <circle cx={cx} cy={cy} r="10" fill={fillColor} />
            <circle cx={cx} cy={cy} r="3.5" fill={strokeColor} />
          </g>
        ))}
      </svg>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      {/* Top-right botanical leaf silhouette */}
      <svg
        className="fl-float-slow absolute -right-10 -top-8 h-64 w-64"
        viewBox="0 0 200 200"
        fill="none"
      >
        <path
          d="M170 30C115 35 65 75 55 145C115 145 160 100 170 30Z"
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth="1.5"
        />
        <path d="M55 145C95 105 130 70 170 30" stroke={strokeColor} strokeWidth="1.5" />
      </svg>

      {/* Bottom-left botanical leaf silhouette */}
      <svg
        className="absolute -bottom-12 -left-10 h-56 w-56 rotate-12"
        viewBox="0 0 200 200"
        fill="none"
      >
        <path
          d="M35 165C45 105 90 60 155 55C145 115 100 155 35 165Z"
          fill={fillColor}
          stroke={strokeColor}
          strokeWidth="1.5"
        />
        <path d="M35 165C75 125 115 90 155 55" stroke={strokeColor} strokeWidth="1.5" />
      </svg>
    </div>
  );
}
