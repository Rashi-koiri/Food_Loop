import { useEffect, useState } from 'react';
import { Clock, MapPin, Package, Phone, Truck } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DemoBanner from '../../components/common/DemoBanner';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import DonationTimeline from '../../components/donation/DonationTimeline';
import FoodLoopMap from '../../components/map/FoodLoopMap';
import RouteInformation from '../../components/map/RouteInformation';
import { advanceDonationStatus, fetchDonations } from '../../services/donationService';
import { fetchPickupRoute } from '../../services/mapService';
import { formatDateTime } from '../../utils/formatters';
import { WEST_BENGAL_DEFAULT_CENTER } from '../../utils/mapUtils';
import { useToast } from '../../hooks/useToast';

export default function ActivePickups() {
  const { addToast } = useToast();
  const [donations, setDonations] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updating, setUpdating] = useState(false);
  const [route, setRoute] = useState(null);
  const [routeLoading, setRouteLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchDonations({});
      const relevant = res.data.filter((d) =>
        ['claimed', 'picked_up', 'completed'].includes(d.status)
      );
      setDonations(relevant);
      if (relevant[0]) setActiveId(relevant[0].id);
    } catch (err) {
      setError(err.message || 'Unable to load active pickups.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const active = donations.find((d) => d.id === activeId) || donations[0];

  useEffect(() => {
    if (!active?.coordinates) {
      setRoute(null);
      return;
    }
    const origin = active.claimedBy?.coordinates || WEST_BENGAL_DEFAULT_CENTER;
    let cancelled = false;
    setRouteLoading(true);
    fetchPickupRoute(origin, active.coordinates).then((res) => {
      if (!cancelled) {
        setRoute(res);
        setRouteLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [active?.id, active?.coordinates, active?.claimedBy?.coordinates]);

  const handleAdvance = async (nextStatus) => {
    if (!active) return;
    setUpdating(true);
    try {
      const res = await advanceDonationStatus(active.id, nextStatus);
      setDonations((prev) => prev.map((d) => (d.id === active.id ? res.data : d)));
      addToast(`Pickup marked as ${nextStatus.replace('_', ' ')} (demo).`, 'success');
    } catch (err) {
      addToast(err.message || 'Could not update pickup.', 'error');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <DashboardLayout
      role="ngo"
      title="Active Pickups"
      breadcrumbs={[{ label: 'NGO Portal', to: '/ngo/dashboard' }, { label: 'Active Pickups' }]}
    >
      <div className="space-y-6">
        <DemoBanner compact message="Pickup dispatch statuses and actions below are simulated in local demo memory." />

        {loading ? (
          <Loader label="Loading pickup schedule..." />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : donations.length === 0 ? (
          <EmptyState
            icon={Truck}
            title="No active pickups"
            description="Claim an available food donation from Discover Food to coordinate pickup."
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Upcoming Pickups List */}
            <div className="fl-card p-4 lg:col-span-5 space-y-3 h-fit">
              <p className="px-1 text-xs font-semibold uppercase tracking-wider text-[#78847B]">
                Pickup Queue ({donations.length})
              </p>
              <div className="space-y-2.5">
                {donations.map((d) => {
                  const isSelected = d.id === active?.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setActiveId(d.id)}
                      className={`w-full rounded-xl border p-4 text-left transition-all ${
                        isSelected
                          ? 'border-[#164B35] bg-[#EAF2E8]/70 shadow-sm'
                          : 'border-[#E5EAE3] bg-white hover:bg-[#F7F5EC]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[#78847B]">{d.id}</span>
                        <StatusBadge status={d.status} />
                      </div>
                      <p className="mt-1.5 text-sm font-bold text-[#103B2B]">{d.foodName}</p>
                      <div className="mt-2 space-y-1 text-xs text-[#5A675E]">
                        <p className="flex items-center gap-1.5">
                          <Package className="h-3.5 w-3.5 text-[#2E7650]" />
                          {d.quantity} {d.unit} · {d.donorName}
                        </p>
                        <p className="flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5 text-[#2E7650]" />
                          {d.claimedBy?.pickupWindow || formatDateTime(d.bestBefore)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active Pickup Detail & Timeline */}
            {active && (
              <div className="space-y-6 lg:col-span-7">
                <div className="fl-card p-5 sm:p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E5EAE3] pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#78847B]">{active.id}</span>
                        <StatusBadge status={active.status} />
                      </div>
                      <h2 className="mt-1.5 text-xl font-extrabold text-[#103B2B]">
                        {active.foodName}
                      </h2>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {active.status === 'claimed' && (
                        <Button
                          size="sm"
                          loading={updating}
                          onClick={() => handleAdvance('picked_up')}
                        >
                          Confirm Food Collected
                        </Button>
                      )}
                      {active.status === 'picked_up' && (
                        <Button
                          size="sm"
                          loading={updating}
                          onClick={() => handleAdvance('completed')}
                        >
                          Complete Delivery
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-3 text-xs sm:grid-cols-2">
                    <div className="rounded-xl bg-[#F4F6F1] p-3.5 space-y-1">
                      <p className="font-semibold text-[#164B35]">Pickup Location</p>
                      <p className="flex items-start gap-1.5 text-[#202B25]">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2E7650]" />
                        {active.pickupAddress}
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#F4F6F1] p-3.5 space-y-1">
                      <p className="font-semibold text-[#164B35]">Donor Contact</p>
                      <p className="font-bold text-[#202B25]">{active.contactPerson}</p>
                      <p className="flex items-center gap-1.5 text-[#5A675E]">
                        <Phone className="h-3.5 w-3.5 text-[#2E7650]" />
                        {active.contactPhone}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="fl-card p-5 sm:p-6">
                  <h3 className="mb-5 text-base font-bold text-[#103B2B]">Tracking Progress</h3>
                  <DonationTimeline steps={active.timeline} />
                </div>

                <div className="grid gap-4 md:grid-cols-12">
                  <div className="md:col-span-7">
                    <FoodLoopMap
                      donations={[active]}
                      center={active.coordinates}
                      zoom={13}
                      routePolyline={route?.polyline}
                      routeOrigin={active.claimedBy?.coordinates || WEST_BENGAL_DEFAULT_CENTER}
                      routeDestination={active.coordinates}
                      heightClass="h-[280px]"
                    />
                  </div>
                  <div className="md:col-span-5">
                    <RouteInformation
                      route={route}
                      loading={routeLoading}
                      originLabel={active.claimedBy?.name || 'NGO Dispatch Center'}
                      originCoords={active.claimedBy?.coordinates || WEST_BENGAL_DEFAULT_CENTER}
                      destLabel={active.pickupAddress}
                      destCoords={active.coordinates}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
