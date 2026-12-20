import StatusBadge from '../common/StatusBadge';
import { formatRelativeHours } from '../../utils/formatters';

export default function ActivityList({ items = [], emptyText = 'No recent activity.' }) {
  if (!items.length) {
    return <p className="py-6 text-center text-sm text-[#78847B]">{emptyText}</p>;
  }

  return (
    <ul className="divide-y divide-[#E4E9E2]">
      {items.map((item) => (
        <li key={item.id} className="flex items-start justify-between gap-3 py-3.5 first:pt-0 last:pb-0">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-[#202B25]">{item.title}</p>
            <p className="mt-0.5 text-xs text-[#78847B]">{item.subtitle}</p>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-1">
            {item.status && <StatusBadge status={item.status} />}
            {item.time && (
              <span className="text-[11px] text-[#78847B]">{formatRelativeHours(item.time)}</span>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
