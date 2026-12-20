const STATUS_CONFIG = {
  available: {
    label: 'Available',
    classes: 'bg-[#EAF2E8] text-[#164B35] border-[#cce0c8]',
    dot: 'bg-[#2E7650]',
  },
  claimed: {
    label: 'Claimed',
    classes: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
    dot: 'bg-[#D97706]',
  },
  pickup_scheduled: {
    label: 'Pickup Scheduled',
    classes: 'bg-[#E0F2FE] text-[#075985] border-[#BAE6FD]',
    dot: 'bg-[#0284C7]',
  },
  picked_up: {
    label: 'Picked Up',
    classes: 'bg-[#E0F2FE] text-[#075985] border-[#BAE6FD]',
    dot: 'bg-[#0284C7]',
  },
  completed: {
    label: 'Completed',
    classes: 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]',
    dot: 'bg-[#16A34A]',
  },
  expired: {
    label: 'Expired',
    classes: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
    dot: 'bg-[#DC2626]',
  },
  pending: {
    label: 'Pending',
    classes: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
    dot: 'bg-[#D97706]',
  },
  approved: {
    label: 'Approved',
    classes: 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]',
    dot: 'bg-[#16A34A]',
  },
  rejected: {
    label: 'Rejected',
    classes: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
    dot: 'bg-[#DC2626]',
  },
  pending_verification: {
    label: 'Pending Verification',
    classes: 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A]',
    dot: 'bg-[#D97706]',
  },
  active: {
    label: 'Active',
    classes: 'bg-[#EAF2E8] text-[#164B35] border-[#cce0c8]',
    dot: 'bg-[#2E7650]',
  },
  suspended: {
    label: 'Suspended',
    classes: 'bg-[#FEE2E2] text-[#991B1B] border-[#FECACA]',
    dot: 'bg-[#DC2626]',
  },
  verified: {
    label: 'Verified',
    classes: 'bg-[#DCFCE7] text-[#166534] border-[#BBF7D0]',
    dot: 'bg-[#16A34A]',
  },
  veg: {
    label: 'Veg',
    classes: 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]',
    dot: 'bg-[#059669]',
  },
  'non-veg': {
    label: 'Non-Veg',
    classes: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
    dot: 'bg-[#DC2626]',
  },
};

export default function StatusBadge({ status, label: overrideLabel, className = '' }) {
  const cfg = STATUS_CONFIG[status] || {
    label: overrideLabel || status || 'Unknown',
    classes: 'bg-[#F3F4F6] text-[#374151] border-[#E5E7EB]',
    dot: 'bg-[#6B7280]',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${cfg.classes} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {overrideLabel || cfg.label}
    </span>
  );
}
