import AmbientGlow from './AmbientGlow';
import BotanicalPattern from './BotanicalPattern';
import OrganicShapes from './OrganicShapes';

const VARIANT_CLASSES = {
  'hero-forest': 'bg-gradient-to-br from-[#103B2B] via-[#164B35] to-[#1D5B3E] text-white',
  'cream-warm': 'bg-[#F7F5EC]',
  'ivory-soft': 'bg-[#FAF9F3]',
  'light-green': 'bg-gradient-to-b from-[#EAF2E8]/70 to-[#F7F5EC]',
  'ai-tech': 'bg-gradient-to-br from-[#103B2B] via-[#164B35] to-[#235F42] text-white',
  'dashboard-donor': 'bg-[#FAF9F3]',
  'dashboard-ngo': 'bg-[#F7F5EC]',
  'dashboard-admin': 'bg-[#F4F6F1]',
};

/**
 * Composable page/section atmospheric background container.
 */
export default function NatureBackground({
  variant = 'cream-warm',
  pattern = 'leaves',
  showArcs = false,
  withGrain = true,
  className = '',
  children,
}) {
  const isDark = variant === 'hero-forest' || variant === 'ai-tech';

  return (
    <div className={`relative overflow-hidden ${VARIANT_CLASSES[variant] || VARIANT_CLASSES['cream-warm']} ${className}`}>
      {withGrain && <div aria-hidden="true" className="pointer-events-none absolute inset-0 fl-grain" />}
      <AmbientGlow variant={isDark ? 'forest' : 'light'} />
      {pattern !== 'none' && (
        <BotanicalPattern variant={pattern} tone={isDark ? 'light' : 'dark'} />
      )}
      {showArcs && <OrganicShapes variant="journey-arcs" />}
      <div className="relative z-10">{children}</div>
    </div>
  );
}
