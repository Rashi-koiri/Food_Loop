import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import {
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  MapPin,
  Truck,
  UtensilsCrossed,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/dashboard/StatCard';
import ChartCard from '../../components/dashboard/ChartCard';
import ActivityList from '../../components/dashboard/ActivityList';
import DemoBanner from '../../components/common/DemoBanner';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import DonationCard from '../../components/donation/DonationCard';
import DonationDetailModal from '../../components/donation/DonationDetailModal';
import { claimDonation, fetchDonations } from '../../services/donationService';
import { fetchAiInsights } from '../../services/analyticsService';
import { formatNumber } from '../../utils/formatters';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';

export default function NGODashboard() {
  const { user } = useAuth();
  const { addToast } = useToast();
  const [donations, setDonations] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [claimingId, setClaimingId] = useState(null);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [donRes, anaRes] = await Promise.all([
        fetchDonations({}),
        fetchAiInsights(),
      ]);
      setDonations(donRes.data);
      setCategories(anaRes.data.categoryDistribution);
    } catch (err) {
      setError(err.message || 'Failed to load NGO dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleClaim = async (donation) => {
    setClaimingId(donation.id);
    try {
      const res = await claimDonation(donation.id, user);
      setDonations((prev) => prev.map((d) => (d.id === donation.id ? res.data : d)));
      setSelected((prev) => (prev?.id === donation.id ? res.data : prev));
      addToast(`Claimed "${donation.foodName}" in demo mode!`, 'success');
    } catch (err) {
      addToast(err.message || 'Could not claim donation.', 'error');
    } finally {
      setClaimingId(null);
    }
  };

  const available = donations.filter((d) => d.status === 'available');
  const claimed = donations.filter((d) => d.status === 'claimed');
  const pickedUp = donations.filter((d) => d.status === 'picked_up');
  const completed = donations.filter((d) => d.status === 'completed');
  const mealsSupported = [...claimed, ...pickedUp, ...completed].reduce(
    (acc, d) => acc + (d.estimatedMeals || 0),
    0
  );

  const pickupSchedule = [...claimed, ...pickedUp];

  return (
    <DashboardLayout
      role="ngo"
      title={`Welcome, ${user?.organizationName || 'NGO Partner'}`}
      breadcrumbs={[{ label: 'NGO Portal', to: '/ngo/dashboard' }, { label: 'Overview' }]}
      actions={
        <Link to="/ngo/discover">
          <Button size="sm" icon={Compass}>
            Discover Food
          </Button>
        </Link>
      }
    >
      <div className="space-y-6">
        <DemoBanner compact />

        {loading ? (
          <Loader label="Loading NGO workspace..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadData} />
        ) : (
          <>
            {/* 5 NGO KPIs */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              <StatCard
                label="Available Nearby"
                value={formatNumber(available.length)}
                subtext="Ready to claim"
                icon={Compass}
                accent
              />
              <StatCard
                label="Claimed Donations"
                value={formatNumber(claimed.length)}
                subtext="Assigned to NGO"
                icon={ClipboardCheck}
              />
              <StatCard
                label="Pending Pickups"
                value={formatNumber(pickupSchedule.length)}
                subtext="Active dispatch"
                icon={Truck}
              />
              <StatCard
                label="Completed Pickups"
                value={formatNumber(completed.length)}
                subtext="Demo total"
                icon={CheckCircle2}
              />
              <StatCard
                label="Meals Supported"
                value={formatNumber(mealsSupported)}
                subtext="Illustrative est."
                icon={UtensilsCrossed}
              />
            </div>

            {/* Pickup Schedule + Category Chart + Activity */}
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Pickup Schedule */}
              <div className="fl-card p-5 sm:p-6 lg:col-span-5">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CalendarClock className="h-4.5 w-4.5 text-[#2E7650]" />
                    <h3 className="text-base font-bold text-[#103B2B]">Pickup Schedule</h3>
                  </div>
                  <Link to="/ngo/tracking" className="text-xs font-semibold text-[#2E7650] hover:underline">
                    Manage pickups
                  </Link>
                </div>
                {pickupSchedule.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#78847B]">
                    No upcoming pickups scheduled. Claim a listing below!
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {pickupSchedule.map((item) => (
                      <li
                        key={item.id}
                        className="rounded-xl border border-[#E5EAE3] bg-[#F4F6F1]/70 p-3.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#103B2B]">{item.foodName}</span>
                          <StatusBadge status={item.status} />
                        </div>
                        <p className="mt-1 text-[#5A675E]">{item.donorName}</p>
                        <p className="mt-1 flex items-center gap-1 text-[#2E7650] font-medium">
                          <MapPin className="h-3 w-3" /> {item.area} · {item.claimedBy?.pickupWindow}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Donation Category Chart */}
              <ChartCard
                title="Donation Category Mix"
                subtitle="Sample distribution across rescued food types"
                badge="DEMO"
                className="lg:col-span-4"
              >
                <div className="h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categories}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="46%"
                        innerRadius={45}
                        outerRadius={76}
                        paddingAngle={3}
                      >
                        {categories.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: '12px', borderColor: '#E5EAE3', fontSize: '12px' }} />
                      <Legend wrapperStyle={{ fontSize: '11px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>

              {/* Recent Activity */}
              <div className="fl-card p-5 sm:p-6 lg:col-span-3">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-base font-bold text-[#103B2B]">Recent Activity</h3>
                  <Link to="/ngo/impact" className="text-xs font-semibold text-[#2E7650] hover:underline">
                    Impact
                  </Link>
                </div>
                <ActivityList
                  items={donations.slice(0, 4).map((d) => ({
                    id: d.id,
                    title: d.foodName,
                    subtitle: `${d.area} · ${d.quantity} ${d.unit}`,
                    status: d.status,
                  }))}
                />
              </div>
            </div>

            {/* Nearby Opportunities */}
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-[#103B2B]">Nearby Food Opportunities</h2>
                  <p className="text-xs text-[#78847B]">Sample listings ready to claim in demo mode</p>
                </div>
                <Link to="/ngo/discover">
                  <Button variant="outline" size="sm">
                    Open Map Discovery
                  </Button>
                </Link>
              </div>
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {available.slice(0, 3).map((donation) => (
                  <DonationCard
                    key={donation.id}
                    donation={donation}
                    showClaimButton
                    claimingId={claimingId}
                    onClaim={handleClaim}
                    onViewDetails={setSelected}
                  />
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      <DonationDetailModal
        donation={selected}
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        showClaimAction
        claiming={claimingId === selected?.id}
        onClaim={handleClaim}
      />
    </DashboardLayout>
  );
}
