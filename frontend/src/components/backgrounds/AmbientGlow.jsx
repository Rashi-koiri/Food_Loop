/**
 * Soft radial ambient lighting blobs for atmospheric depth.
 * Always pointer-events-none so interactions are never blocked.
 */
export default function AmbientGlow({ variant = 'light', className = '' }) {
  if (variant === 'forest') {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      >
        <div
          className="absolute -top-32 -left-24 h-[440px] w-[440px] rounded-full opacity-45 blur-[110px]"
          style={{ background: 'radial-gradient(circle, #2E7650 0%, transparent 70%)' }}
        />
        <div
          className="absolute top-1/4 -right-28 h-[480px] w-[480px] rounded-full opacity-35 blur-[120px]"
          style={{ background: 'radial-gradient(circle, #8ABF69 0%, transparent 70%)' }}
        />
        <div
          className="absolute -bottom-32 left-1/3 h-[360px] w-[360px] rounded-full opacity-25 blur-[100px]"
          style={{ background: 'radial-gradient(circle, #2E7650 0%, transparent 70%)' }}
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      <div
        className="absolute -top-24 -right-20 h-[380px] w-[380px] rounded-full opacity-55 blur-[100px]"
        style={{ background: 'radial-gradient(circle, #D8EBD0 0%, transparent 72%)' }}
      />
      <div
        className="absolute bottom-0 -left-20 h-[340px] w-[340px] rounded-full opacity-45 blur-[95px]"
        style={{ background: 'radial-gradient(circle, #EAF2E8 0%, transparent 72%)' }}
      />
    </div>
  );
}
