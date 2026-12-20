import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckCircle2, Clock, Leaf, MapPin, Package, Phone, PlusCircle, Scale } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/dashboard/StatCard';
import ChartCard from '../../components/dashboard/ChartCard';
import ActivityList from '../../components/dashboard/ActivityList';
import DemoBanner from '../../components/common/DemoBanner';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import FoodLoopMap from '../../components/map/FoodLoopMap';
import MapLegend from '../../components/map/MapLegend';
import { fetchDonations } from '../../services/donationService';
import { fetchNearbyNgos } from '../../services/ngoService';
import { fetchDonorAnalytics } from '../../services/analyticsService';
import { formatNumber } from '../../utils/formatters';
import { formatDistance, isValidCoords, WEST_BENGAL_DEFAULT_CENTER } from '../../utils/mapUtils';
import { useAuth } from '../../hooks/useAuth';

export default function DonorDashboard() {
  const { user } = useAuth();
  const [donations, setDonations] = useState([]);
  const [nearbyNgos, setNearbyNgos] = useState([]);
  const [selectedNgo, setSelectedNgo] = useState(null);
  const [weeklyData, setWeeklyData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const donorCenter = isValidCoords(user?.coordinates)
    ? user.coordinates
    : WEST_BENGAL_DEFAULT_CENTER;

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [donRes, anaRes, ngoRes] = await Promise.all([
        fetchDonations({ referenceCoords: donorCenter }),
        fetchDonorAnalytics(),
        fetchNearbyNgos(donorCenter),
      ]);
      const owned = donRes.data.filter(
        (d) => d.donorId === user?.id || d.donorId === 'usr-donor-01'
      );
      setDonations(owned.length ? owned : donRes.data);
      setWeeklyData(anaRes.data.weeklyActivity);
      setNearbyNgos(ngoRes.data);
      if (ngoRes.data[0]) setSelectedNgo(ngoRes.data[0]);
    } catch (err) {
      setError(err.message || 'Failed to load donor dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const activeCount = donations.filter((d) =>
    ['available', 'claimed', 'pickup_scheduled', 'picked_up'].includes(d.status)
  ).length;
  const completedCount = donations.filter((d) => d.status === 'completed').length;
  const totalMeals = donations.reduce((acc, d) => acc + (d.estimatedMeals || 0), 0);
  const totalKg = donations.reduce(
    (acc, d) => acc + (d.unit === 'kg' ? Number(d.quantity) : Math.round(d.estimatedMeals * 0.4)),
    0
  );

  const statusBreakdown = [
    { name: 'Available', value: donations.filter((d) => d.status === 'available').length, color: '#164B35' },
    { name: 'Claimed', value: donations.filter((d) => d.status === 'claimed' || d.status === 'pickup_scheduled').length, color: '#D97706' },
    { name: 'Picked Up', value: donations.filter((d) => d.status === 'picked_up').length, color: '#0284C7' },
    { name: 'Completed', value: completedCount, color: '#8ABF69' },
  ].filter((item) => item.value > 0);

  const recentClaims = donations.filter((d) => d.claimedBy).slice(0, 4);

  return (
    <DashboardLayout
      role="donor"
      title={`Good morning, ${user?.name?.split(' ')[0] || 'Donor'}`}
      breadcrumbs={[{ label: 'Donor Portal', to: '/donor/dashboard' }, { label: 'Overview' }]}
      actions={
        <Link to="/donor/add-donation">
          <Button size="sm" icon={PlusCircle}>
            Add Donation
          </Button>
        </Link>
      }
    >
      <div className="space-y-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <p className="text-sm text-[#5A675E]">
            Here&apos;s an overview of your food redistribution activity.
          </p>
          <span className="text-xs font-medium text-[#78847B]">
            {user?.organizationName} · Demo Session
          </span>
        </div>

        <DemoBanner compact />

        {loading ? (
          <Loader label="Loading donor overview..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadData} />
        ) : (
          <>
            {/* 4 Key Statistics */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Total Donations"
                value={formatNumber(donations.length)}
                subtext="Demo listings"
                icon={Package}
                accent
              />
              <StatCard
                label="Active Donations"
                value={formatNumber(activeCount)}
                subtext="Available or in progress"
                icon={Clock}
              />
              <StatCard
                label="Completed Donations"
                value={formatNumber(completedCount)}
                subtext="Successfully delivered"
                icon={CheckCircle2}
              />
              <StatCard
                label="Total Food Rescued"
                value={`${formatNumber(totalKg)} kg`}
                trend={`~${formatNumber(totalMeals)} meals`}
                icon={Scale}
              />
            </div>

            {/* Charts Row */}
            <div className="grid gap-6 lg:grid-cols-12">
              <ChartCard
                title="Weekly Donation Activity"
                subtitle="Kilograms listed per day across sample week"
                badge="DEMO"
                className="lg:col-span-7"
              >
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={weeklyData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5EAE3" vertical={false} />
                      <XAxis dataKey="day" tick={{ fill: '#78847B', fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: '#78847B', fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#FFFFFF',
                          borderColor: '#E5EAE3',
                          borderRadius: '12px',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="kg" name="Food (kg)" fill="#164B35" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>

              <ChartCard
                title="Donation Status Breakdown"
                subtitle="Distribution across your active & past listings"
                badge="DEMO"
                className="lg:col-span-5"
              >
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusBreakdown}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="46%"
                        innerRadius={52}
                        outerRadius={82}
                        paddingAngle={3}
                      >
                        {statusBreakdown.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: '12px', borderColor: '#E5EAE3', fontSize: '12px' }} />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>
            </div>

            {/* Activity + Recent NGO Claims + Impact Summary */}
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="fl-card p-5 sm:p-6 lg:col-span-5">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-base font-bold text-[#103B2B]">Recent Donation Activity</h3>
                  <Link to="/donor/donations" className="text-xs font-semibold text-[#2E7650] hover:underline">
                    Manage all
                  </Link>
                </div>
                <ActivityList
                  items={donations.slice(0, 4).map((d) => ({
                    id: d.id,
                    title: d.foodName,
                    subtitle: `${d.quantity} ${d.unit} · ${d.area}`,
                    status: d.status,
                    time: d.preparedAt,
                  }))}
                />
              </div>

              <div className="fl-card p-5 sm:p-6 lg:col-span-4">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="text-base font-bold text-[#103B2B]">Recent NGO Claims</h3>
                  <Link to="/donor/tracking" className="text-xs font-semibold text-[#2E7650] hover:underline">
                    Track
                  </Link>
                </div>
                <ActivityList
                  emptyText="No NGO claims yet in this session."
                  items={recentClaims.map((d) => ({
                    id: `claim-${d.id}`,
                    title: d.claimedBy.name,
                    subtitle: `${d.foodName} · ${d.claimedBy.pickupWindow}`,
                    status: d.status,
                  }))}
                />
              </div>

              <div className="fl-gradient-hero flex flex-col justify-between rounded-2xl p-6 text-white shadow-md lg:col-span-3">
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-[#8ABF69]">
                    <Leaf className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-white">Impact Summary</h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#d7e6da]">
                    Your sample listings represent approximately{' '}
                    <strong className="text-white">{formatNumber(totalMeals)} meals</strong>{' '}
                    redirected away from landfills.
                  </p>
                </div>
                <div className="mt-6 space-y-2">
                  <Link to="/donor/add-donation">
                    <Button variant="accent" size="sm" fullWidth icon={PlusCircle}>
                      Quick Add Donation
                    </Button>
                  </Link>
                </div>
              </div>
            </div>

            {/* Geographic Map: Active Donations & Nearby NGOs */}
            <div className="fl-card p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-[#103B2B]">
                    Donation Locations &amp; Nearby NGOs (Sample West Bengal Data)
                  </h3>
                  <p className="text-xs text-[#78847B]">
                    Click an NGO marker or card to view approximate distance and contact info
                  </p>
                </div>
                <MapLegend showNgos />
              </div>

              <div className="grid gap-5 lg:grid-cols-12">
                <div className="lg:col-span-8">
                  <FoodLoopMap
                    donations={donations.filter((d) =>
                      ['available', 'claimed', 'pickup_scheduled'].includes(d.status)
                    )}
                    ngos={nearbyNgos}
                    center={selectedNgo?.coordinates || donorCenter}
                    zoom={12}
                    userLocation={donorCenter}
                    selectedNgoId={selectedNgo?.id}
                    onSelectNgo={setSelectedNgo}
                    heightClass="h-[360px]"
                  />
                </div>

                <div className="lg:col-span-4 space-y-2.5 max-h-[360px] overflow-y-auto pr-1">
                  {nearbyNgos.map((ngo) => {
                    const active = selectedNgo?.id === ngo.id;
                    return (
                      <button
                        key={ngo.id}
                        type="button"
                        onClick={() => setSelectedNgo(ngo)}
                        className={`w-full rounded-xl border p-3.5 text-left transition-all ${
                          active
                            ? 'border-[#164B35] bg-[#EAF2E8]/75 shadow-xs'
                            : 'border-[#E5EAE3] bg-white hover:bg-[#F4F6F1]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-[#103B2B]">
                            {ngo.organizationName}
                          </span>
                          <StatusBadge
                            status={ngo.verified ? 'verified' : 'pending_verification'}
                          />
                        </div>
                        <p className="mt-1 flex items-center gap-1 text-[11px] text-[#5A675E]">
                          <MapPin className="h-3 w-3 text-[#2E7650]" />
                          {ngo.area} · {formatDistance(ngo.distanceKm)}
                        </p>
                        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#78847B]">
                          <Phone className="h-3 w-3" /> {ngo.phone}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
