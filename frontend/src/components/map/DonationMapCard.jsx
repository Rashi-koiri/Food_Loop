import { Building2, Clock, MapPin, Navigation, Package } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';
import Button from '../common/Button';
import { formatDateTime } from '../../utils/formatters';
import { formatDistance } from '../../utils/mapUtils';

export default function DonationMapCard({
  donation,
  onViewDetails,
  onRequestDonation,
  onShowRoute,
  requesting = false,
  canRequest = true,
}) {
  if (!donation) return null;

  const isAvailable = donation.status === 'available';

  return (
    <div className="fl-card p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#2E7650]">
            {donation.category}
          </p>
          <h3 className="mt-0.5 text-base font-extrabold text-[#103B2B] leading-snug">
            {donation.foodName}
          </h3>
        </div>
        <StatusBadge status={donation.status} />
      </div>

      <div className="space-y-2 rounded-xl bg-[#F4F6F1] p-3.5 text-xs text-[#4E5C53]">
        <p className="flex items-center gap-2">
          <Package className="h-3.5 w-3.5 shrink-0 text-[#2E7650]" />
          <span>
            <strong className="text-[#202B25]">
              {donation.quantity} {donation.unit}
            </strong>{' '}
            (~{donation.estimatedMeals} meals)
          </span>
        </p>
        {donation.preparedAt && (
          <p className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 shrink-0 text-[#2E7650]" />
            <span>Prepared: {formatDateTime(donation.preparedAt)}</span>
          </p>
        )}
        {donation.bestBefore && (
          <p className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
            <span>Safe pickup before: {formatDateTime(donation.bestBefore)}</span>
          </p>
        )}
        <p className="flex items-center gap-2">
          <Building2 className="h-3.5 w-3.5 shrink-0 text-[#2E7650]" />
          <span>{donation.donorName}</span>
        </p>
        <p className="flex items-start gap-2">
          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2E7650]" />
          <span>{donation.pickupAddress}</span>
        </p>
        <p className="font-semibold text-[#164B35]">
          Approx. distance: {formatDistance(donation.distanceKm)}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => onViewDetails?.(donation)}>
          View Details
        </Button>
        {onShowRoute && (
          <Button variant="secondary" size="sm" icon={Navigation} onClick={() => onShowRoute(donation)}>
            Route
          </Button>
        )}
        {canRequest && isAvailable && onRequestDonation && (
          <Button
            size="sm"
            loading={requesting}
            onClick={() => onRequestDonation(donation)}
          >
            Request Donation
          </Button>
        )}
      </div>

      {!isAvailable && (
        <p className="text-[11px] font-medium text-[#78847B]">
          This donation is {donation.status.replace('_', ' ')} and cannot be requested.
        </p>
      )}
    </div>
  );
}
