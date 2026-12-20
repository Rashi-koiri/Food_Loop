import { Loader2 } from 'lucide-react';

export default function Loader({ label = 'Loading data...', fullScreen = false }) {
  const wrapperClass = fullScreen
    ? 'fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#F7F5EC]/90'
    : 'flex flex-col items-center justify-center py-14 px-4';

  return (
    <div className={wrapperClass} role="status" aria-live="polite">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EAF2E8] text-[#164B35]">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
      <p className="mt-3 text-sm font-medium text-[#78847B]">{label}</p>
    </div>
  );
}
