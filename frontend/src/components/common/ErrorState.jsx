import { AlertTriangle, RotateCw } from 'lucide-react';
import Button from './Button';

export default function ErrorState({
  title = 'Something went wrong',
  message = 'We could not load this information right now. Please try again.',
  onRetry,
}) {
  return (
    <div className="rounded-2xl border border-[#fecaca] bg-[#fef2f2] px-6 py-10 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-[#B91C1C] shadow-sm">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <h3 className="mt-3 text-base font-bold text-[#7F1D1D]">{title}</h3>
      <p className="mt-1 text-sm text-[#991B1B]/90">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" icon={RotateCw} onClick={onRetry} className="mt-4">
          Try Again
        </Button>
      )}
    </div>
  );
}
