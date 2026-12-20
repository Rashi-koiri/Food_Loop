import NatureBackground from './NatureBackground';

export default function SectionBackground({
  variant = 'cream-warm',
  pattern = 'none',
  showArcs = false,
  className = '',
  children,
}) {
  return (
    <NatureBackground
      variant={variant}
      pattern={pattern}
      showArcs={showArcs}
      className={className}
    >
      {children}
    </NatureBackground>
  );
}
