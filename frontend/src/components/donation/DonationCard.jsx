import { Clock, MapPin, Package, User } from 'lucide-react';
import Button from '../common/Button';
import StatusBadge from '../common/StatusBadge';
import { formatDateTime } from '../../utils/formatters';

export default function DonationCard({
  donation,
  onViewDetails,
  onClaim,
  claimingId,
  showClaimButton = false,
}) {
  const isAvailable = donation.status === 'available';

  return (
    <article className="fl-card fl-card-hover flex h-full flex-col overflow-hidden">
      {/* Image */}
      <div className="relative h-44 w-full overflow-hidden bg-[#EAF2E8]">
        <img
          src={donation.imageUrl}
          alt={donation.foodName}
          className="h-full w-full object-cover transition-transform duration-300 hover:scale-105"
          loading="lazy"
        />
        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <StatusBadge status={donation.status} />
          <StatusBadge status={donation.dietaryType} />
        </div>
        {donation.distanceKm != null && (
          <span className="absolute bottom-3 right-3 rounded-full bg-[#103B2B]/85 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
            {donation.distanceKm} km away
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2E7650]">
          {donation.category}
        </p>
        <h3 className="mt-1 line-clamp-1 text-base font-bold text-[#202B25]">
          {donation.foodName}
        </h3>

        <div className="mt-3 space-y-1.5 text-xs text-[#5A675E]">
          <p className="flex items-center gap-2">
            <Package className="h-3.5 w-3.5 shrink-0 text-[#2E7650]" />
            <span>
              <strong className="text-[#202B25]">
                {donation.quantity} {donation.unit}
              </strong>{' '}
              · ~{donation.estimatedMeals} meals
            </span>
          </p>
          <p className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 shrink-0 text-[#2E7650]" />
            <span>Pickup before: {formatDateTime(donation.bestBefore)}</span>
          </p>
          <p className="flex items-center gap-2">
            <User className="h-3.5 w-3.5 shrink-0 text-[#2E7650]" />
            <span className="truncate">{donation.donorName}</span>
          </p>
          <p className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#2E7650]" />
            <span className="truncate">{donation.area}</span>
          </p>
        </div>

        {/* Actions */}
        <div className="mt-auto flex items-center gap-2.5 pt-4">
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={() => onViewDetails?.(donation)}
          >
            View Details
          </Button>
          {showClaimButton && isAvailable && (
            <Button
              variant="primary"
              size="sm"
              className="flex-1"
              loading={claimingId === donation.id}
              onClick={() => onClaim?.(donation)}
            >
              Claim
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
