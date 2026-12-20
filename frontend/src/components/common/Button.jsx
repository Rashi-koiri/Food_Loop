import { Loader2 } from 'lucide-react';

const VARIANTS = {
  primary:
    'bg-[#164B35] text-white hover:bg-[#103B2B] shadow-sm focus-visible:ring-[#164B35]',
  secondary:
    'bg-[#EAF2E8] text-[#164B35] hover:bg-[#dce9d9] border border-[#d2dfd0] focus-visible:ring-[#2E7650]',
  accent:
    'bg-[#8ABF69] text-[#103B2B] hover:bg-[#7cb25a] font-semibold shadow-sm focus-visible:ring-[#8ABF69]',
  outline:
    'bg-white text-[#164B35] border border-[#d5ddd3] hover:bg-[#F7F5EC] hover:border-[#164B35]/40 focus-visible:ring-[#164B35]',
  ghost:
    'bg-transparent text-[#202B25] hover:bg-[#EAF2E8] hover:text-[#164B35] focus-visible:ring-[#164B35]',
  danger:
    'bg-[#991B1B] text-white hover:bg-[#7F1D1D] focus-visible:ring-[#991B1B]',
};

const SIZES = {
  sm: 'px-3.5 py-2 text-xs rounded-lg gap-1.5',
  md: 'px-4.5 py-2.5 text-sm rounded-xl gap-2',
  lg: 'px-6 py-3.5 text-sm rounded-xl gap-2.5 font-semibold',
};

export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  type = 'button',
  className = '',
  icon: Icon,
  iconRight: IconRight,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-medium transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed ${
        VARIANTS[variant] || VARIANTS.primary
      } ${SIZES[size] || SIZES.md} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" />
      ) : Icon ? (
        <Icon className="h-4 w-4 shrink-0" />
      ) : null}
      <span>{children}</span>
      {!loading && IconRight ? <IconRight className="h-4 w-4 shrink-0" /> : null}
    </button>
  );
}
