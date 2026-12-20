import { CheckCircle2, Circle } from 'lucide-react';
import { formatDateTime } from '../../utils/formatters';

export default function DonationTimeline({ steps = [] }) {
  return (
    <ol className="relative space-y-5 pl-2">
      {steps.map((step, index) => {
        const isLast = index === steps.length - 1;
        return (
          <li key={step.step || index} className="relative flex gap-4">
            {/* Connector line */}
            {!isLast && (
              <span
                aria-hidden="true"
                className={`absolute left-[11px] top-6 h-[calc(100%+4px)] w-0.5 ${
                  step.completed ? 'bg-[#2E7650]' : 'bg-[#E4E9E2]'
                }`}
              />
            )}

            {/* Icon */}
            <div className="relative z-10 mt-0.5 shrink-0">
              {step.completed ? (
                <CheckCircle2 className="h-6 w-6 rounded-full bg-white text-[#164B35]" />
              ) : (
                <Circle className="h-6 w-6 rounded-full bg-white text-[#cbd5cb]" />
              )}
            </div>

            {/* Content */}
            <div className="flex-1 pb-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p
                  className={`text-sm font-bold ${
                    step.completed ? 'text-[#103B2B]' : 'text-[#78847B]'
                  }`}
                >
                  {index + 1}. {step.label}
                </p>
                {step.time && (
                  <span className="text-[11px] font-medium text-[#78847B]">
                    {formatDateTime(step.time)}
                  </span>
                )}
              </div>
              {step.note && (
                <p className="mt-0.5 text-xs text-[#5A675E]">{step.note}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
