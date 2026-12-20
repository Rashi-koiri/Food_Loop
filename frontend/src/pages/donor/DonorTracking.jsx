import { useEffect, useState } from 'react';
import { Building2, HeartHandshake, MapPin, Package, Phone } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DemoBanner from '../../components/common/DemoBanner';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import StatusBadge from '../../components/common/StatusBadge';
import DonationTimeline from '../../components/donation/DonationTimeline';
import { fetchDonations } from '../../services/donationService';
import { formatDateTime } from '../../utils/formatters';

export default function DonorTracking() {
  const [donations, setDonations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchDonations({});
      setDonations(res.data);
      const preferred =
        res.data.find((d) => d.status === 'claimed') ||
        res.data.find((d) => d.status === 'picked_up') ||
        res.data[0];
      if (preferred) setActiveId(preferred.id);
    } catch (err) {
      setError(err.message || 'Unable to load tracking data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const active = donations.find((d) => d.id === activeId) || donations[0];

  return (
    <DashboardLayout
      role="donor"
      title="Donation Tracking"
      breadcrumbs={[{ label: 'Donor Portal', to: '/donor/dashboard' }, { label: 'Tracking' }]}
    >
      <div className="space-y-6">
        <DemoBanner compact message="Tracking progress and timestamps below are illustrative demo data." />

        {loading ? (
          <Loader label="Loading donation timeline..." />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : !active ? null : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Selector */}
            <div className="fl-card p-4 lg:col-span-4 space-y-2 h-fit">
              <p className="px-2 pb-1 text-xs font-semibold uppercase tracking-wider text-[#78847B]">
                Your Listings
              </p>
              <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
                {donations.map((d) => {
                  const isActive = d.id === active.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setActiveId(d.id)}
                      className={`w-full rounded-xl border p-3.5 text-left transition-all ${
                        isActive
                          ? 'border-[#164B35] bg-[#EAF2E8]/70 shadow-sm'
                          : 'border-[#E5EAE3] bg-white hover:bg-[#F7F5EC]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[#78847B]">{d.id}</span>
                        <StatusBadge status={d.status} />
                      </div>
                      <p className="mt-1.5 line-clamp-1 text-sm font-bold text-[#103B2B]">
                        {d.foodName}
                      </p>
                      <p className="mt-0.5 text-xs text-[#5A675E]">
                        {d.quantity} {d.unit} · {d.area}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tracking Detail */}
            <div className="space-y-6 lg:col-span-8">
              <div className="fl-card p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E5EAE3] pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#78847B]">{active.id}</span>
                      <StatusBadge status={active.status} />
                      <StatusBadge status={active.dietaryType} />
                    </div>
                    <h2 className="mt-1.5 text-xl font-extrabold text-[#103B2B]">
                      {active.foodName}
                    </h2>
                  </div>
                </div>

                <div className="mt-5 grid gap-4 sm:grid-cols-3">
                  <div className="rounded-xl bg-[#F4F6F1] p-3.5 text-xs">
                    <p className="flex items-center gap-1.5 font-semibold text-[#164B35]">
                      <Building2 className="h-3.5 w-3.5" /> Donor
                    </p>
                    <p className="mt-1.5 font-bold text-[#202B25]">{active.donorName}</p>
                    <p className="text-[#5A675E]">{active.contactPerson}</p>
                    <p className="mt-1 flex items-center gap-1 text-[#5A675E]">
                      <Phone className="h-3 w-3" /> {active.contactPhone}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#F4F6F1] p-3.5 text-xs">
                    <p className="flex items-center gap-1.5 font-semibold text-[#164B35]">
                      <HeartHandshake className="h-3.5 w-3.5" /> Claiming NGO
                    </p>
                    {active.claimedBy ? (
                      <>
                        <p className="mt-1.5 font-bold text-[#202B25]">{active.claimedBy.name}</p>
                        <p className="text-[#5A675E]">{active.claimedBy.contactPerson}</p>
                        <p className="mt-1 font-medium text-[#2E7650]">
                          {active.claimedBy.pickupWindow}
                        </p>
                      </>
                    ) : (
                      <p className="mt-1.5 text-[#78847B]">Awaiting NGO claim</p>
                    )}
                  </div>

                  <div className="rounded-xl bg-[#F4F6F1] p-3.5 text-xs">
                    <p className="flex items-center gap-1.5 font-semibold text-[#164B35]">
                      <Package className="h-3.5 w-3.5" /> Pickup Details
                    </p>
                    <p className="mt-1.5 font-bold text-[#202B25]">
                      {active.quantity} {active.unit} (~{active.estimatedMeals} meals)
                    </p>
                    <p className="text-[#5A675E]">Before: {formatDateTime(active.bestBefore)}</p>
                    <p className="mt-1 flex items-start gap-1 text-[#5A675E]">
                      <MapPin className="mt-0.5 h-3 w-3 shrink-0" /> {active.pickupAddress}
                    </p>
                  </div>
                </div>
              </div>

              <div className="fl-card p-5 sm:p-6">
                <h3 className="mb-5 text-base font-bold text-[#103B2B]">
                  5-Stage Redistribution Progress
                </h3>
                <DonationTimeline steps={active.timeline} />
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
