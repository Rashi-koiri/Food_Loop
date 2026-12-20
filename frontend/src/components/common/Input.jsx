import { forwardRef } from 'react';

const Input = forwardRef(function Input(
  {
    label,
    id,
    error,
    helperText,
    required = false,
    icon: Icon,
    rightSlot,
    className = '',
    containerClassName = '',
    ...props
  },
  ref
) {
  const inputId = id || props.name;

  return (
    <div className={`flex flex-col gap-1.5 ${containerClassName}`}>
      {label && (
        <label
          htmlFor={inputId}
          className="text-sm font-medium text-[#202B25] flex items-center gap-1"
        >
          <span>{label}</span>
          {required && <span className="text-[#B91C1C]">*</span>}
        </label>
      )}
      <div className="relative flex items-center">
        {Icon && (
          <Icon className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#78847B]" />
        )}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={Boolean(error)}
          className={`w-full rounded-xl border bg-white py-2.5 text-sm text-[#202B25] placeholder:text-[#98A39B] transition-colors focus:outline-none focus:ring-2 focus:ring-[#164B35]/20 ${
            Icon ? 'pl-10' : 'pl-3.5'
          } ${rightSlot ? 'pr-11' : 'pr-3.5'} ${
            error
              ? 'border-[#DC2626] focus:border-[#DC2626] focus:ring-[#DC2626]/20'
              : 'border-[#E4E9E2] focus:border-[#164B35]'
          } ${className}`}
          {...props}
        />
        {rightSlot && <div className="absolute right-2.5 flex items-center">{rightSlot}</div>}
      </div>
      {error ? (
        <p className="text-xs text-[#B91C1C]" role="alert">
          {error}
        </p>
      ) : helperText ? (
        <p className="text-xs text-[#78847B]">{helperText}</p>
      ) : null}
    </div>
  );
});

export default Input;
