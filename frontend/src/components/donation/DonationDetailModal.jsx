import { Clock, MapPin, Package, Phone, User } from 'lucide-react';
import Modal from '../common/Modal';
import Button from '../common/Button';
import StatusBadge from '../common/StatusBadge';
import { formatDateTime, formatINR } from '../../utils/formatters';

export default function DonationDetailModal({
  donation,
  isOpen,
  onClose,
  onClaim,
  claiming = false,
  showClaimAction = false,
}) {
  if (!donation) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={donation.foodName}
      subtitle={`${donation.id} · ${donation.category}`}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-5">
        <div className="relative h-52 w-full overflow-hidden rounded-2xl bg-[#EAF2E8]">
          <img
            src={donation.imageUrl}
            alt={donation.foodName}
            className="h-full w-full object-cover"
          />
          <div className="absolute left-3 top-3 flex gap-2">
            <StatusBadge status={donation.status} />
            <StatusBadge status={donation.dietaryType} />
          </div>
        </div>

        <p className="text-sm leading-relaxed text-[#4E5C53]">{donation.description}</p>

        <div className="grid gap-3 rounded-2xl border border-[#E4E9E2] bg-[#F7F5EC]/60 p-4 sm:grid-cols-2">
          <div className="flex items-start gap-2.5 text-sm">
            <Package className="mt-0.5 h-4 w-4 text-[#2E7650]" />
            <div>
              <p className="text-xs text-[#78847B]">Quantity & Estimate</p>
              <p className="font-semibold text-[#202B25]">
                {donation.quantity} {donation.unit} (~{donation.estimatedMeals} meals)
              </p>
              <p className="text-xs text-[#78847B]">
                Est. value: {formatINR(donation.estimatedValueINR)} (demo)
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 text-sm">
            <Clock className="mt-0.5 h-4 w-4 text-[#2E7650]" />
            <div>
              <p className="text-xs text-[#78847B]">Freshness Window</p>
              <p className="font-semibold text-[#202B25]">
                Best before: {formatDateTime(donation.bestBefore)}
              </p>
              <p className="text-xs text-[#78847B]">
                Prepared: {formatDateTime(donation.preparedAt)}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 text-sm">
            <MapPin className="mt-0.5 h-4 w-4 text-[#2E7650]" />
            <div>
              <p className="text-xs text-[#78847B]">Pickup Location</p>
              <p className="font-semibold text-[#202B25]">{donation.pickupAddress}</p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 text-sm">
            <User className="mt-0.5 h-4 w-4 text-[#2E7650]" />
            <div>
              <p className="text-xs text-[#78847B]">Donor Contact</p>
              <p className="font-semibold text-[#202B25]">{donation.donorName}</p>
              <p className="flex items-center gap-1 text-xs text-[#5A675E]">
                <Phone className="h-3 w-3" /> {donation.contactPerson} · {donation.contactPhone}
              </p>
            </div>
          </div>
        </div>

        {donation.specialInstructions && (
          <div className="rounded-xl border border-[#E4E9E2] bg-[#EAF2E8]/50 px-4 py-3 text-xs text-[#202B25]">
            <span className="font-semibold text-[#164B35]">Pickup Instructions: </span>
            {donation.specialInstructions}
          </div>
        )}

        {donation.claimedBy && (
          <div className="rounded-xl border border-[#fde68a] bg-[#fef3c7]/60 px-4 py-3 text-xs text-[#92400e]">
            <span className="font-semibold">Claimed by: </span>
            {donation.claimedBy.name} · {donation.claimedBy.pickupWindow}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#E4E9E2] pt-4">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          {showClaimAction && donation.status === 'available' && (
            <Button loading={claiming} onClick={() => onClaim?.(donation)}>
              Claim Donation (Demo)
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}
