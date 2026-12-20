import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Clock, MapPin, Package, PlusCircle, Search } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DemoBanner from '../../components/common/DemoBanner';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import DonationDetailModal from '../../components/donation/DonationDetailModal';
import { FOOD_CATEGORIES } from '../../data/mockDonations';
import { fetchDonations } from '../../services/donationService';
import { formatDateTime } from '../../utils/formatters';
import { useAuth } from '../../hooks/useAuth';

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'available', label: 'Available' },
  { value: 'claimed', label: 'Claimed' },
  { value: 'pickup_scheduled', label: 'Pickup Scheduled' },
  { value: 'completed', label: 'Completed' },
  { value: 'expired', label: 'Expired' },
];

export default function DonorDonations() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab');

  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialTab === 'history' ? 'completed' : 'all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [selected, setSelected] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchDonations({});
      const owned = res.data.filter(
        (d) => d.donorId === user?.id || d.donorId === 'usr-donor-01'
      );
      setDonations(owned.length ? owned : res.data);
    } catch (err) {
      setError(err.message || 'Unable to load your donations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  useEffect(() => {
    if (initialTab === 'history') setStatusFilter('completed');
  }, [initialTab]);

  const filtered = donations.filter((d) => {
    const matchesSearch =
      !search.trim() ||
      d.foodName.toLowerCase().includes(search.toLowerCase()) ||
      d.id.toLowerCase().includes(search.toLowerCase()) ||
      d.area.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'all' || d.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || d.category === categoryFilter;
    return matchesSearch && matchesStatus && matchesCategory;
  });

  return (
    <DashboardLayout
      role="donor"
      title={initialTab === 'history' ? 'Donation History' : 'My Donations'}
      breadcrumbs={[
        { label: 'Donor Portal', to: '/donor/dashboard' },
        { label: initialTab === 'history' ? 'History' : 'My Donations' },
      ]}
      actions={
        <Link to="/donor/add-donation">
          <Button size="sm" icon={PlusCircle}>
            Add Donation
          </Button>
        </Link>
      }
    >
      <div className="space-y-6">
        <p className="text-sm text-[#5A675E]">
          Search, filter, and inspect all surplus food donations you have listed in this demo session.
        </p>

        <DemoBanner compact />

        {/* Search & Filters */}
        <div className="fl-card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-6">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78847B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by food name, ID, or location..."
              aria-label="Search donations"
              className="w-full rounded-xl border border-[#E5EAE3] bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#202B25] placeholder:text-[#98A39B] focus:border-[#164B35] focus:outline-none"
            />
          </div>
          <div className="lg:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter by status"
              className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3 py-2.5 text-sm text-[#202B25] focus:border-[#164B35] focus:outline-none"
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-3">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by category"
              className="w-full rounded-xl border border-[#E5EAE3] bg-white px-3 py-2.5 text-sm text-[#202B25] focus:border-[#164B35] focus:outline-none"
            >
              <option value="all">All Categories</option>
              {FOOD_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <Loader label="Loading your donations..." />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No matching donations found"
            description="Adjust your search or filters, or create a new surplus food listing."
            actionLabel="Add Donation"
            onAction={() => navigate('/donor/add-donation')}
          />
        ) : (
          <>
            {/* Desktop Table */}
            <div className="fl-card hidden overflow-hidden md:block">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#F7F5EC] text-xs font-semibold uppercase tracking-wider text-[#5A675E]">
                    <tr>
                      <th className="px-5 py-3.5">Food</th>
                      <th className="px-4 py-3.5">Quantity</th>
                      <th className="px-4 py-3.5">Created</th>
                      <th className="px-4 py-3.5">Expiry</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-4 py-3.5">NGO Info</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EAE3]">
                    {filtered.map((d) => (
                      <tr key={d.id} className="hover:bg-[#F7F5EC]/50 transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <img
                              src={d.imageUrl}
                              alt={d.foodName}
                              className="h-11 w-11 rounded-xl object-cover border border-[#E5EAE3]"
                            />
                            <div>
                              <p className="font-semibold text-[#202B25]">{d.foodName}</p>
                              <p className="text-xs text-[#78847B]">{d.id} · {d.category}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 font-medium text-[#202B25]">
                          {d.quantity} {d.unit}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#5A675E]">
                          {formatDateTime(d.preparedAt)}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#5A675E]">
                          {formatDateTime(d.bestBefore)}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={d.status} />
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#5A675E]">
                          {d.claimedBy ? (
                            <div>
                              <p className="font-semibold text-[#202B25]">{d.claimedBy.name}</p>
                              <p>{d.claimedBy.pickupWindow}</p>
                            </div>
                          ) : (
                            'Awaiting NGO'
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex gap-2">
                            <Button variant="outline" size="sm" onClick={() => setSelected(d)}>
                              View Details
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Cards */}
            <div className="grid gap-4 md:hidden">
              {filtered.map((d) => (
                <div key={d.id} className="fl-card p-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <img
                      src={d.imageUrl}
                      alt={d.foodName}
                      className="h-16 w-16 shrink-0 rounded-xl object-cover border border-[#E5EAE3]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-[#78847B]">{d.id}</span>
                        <StatusBadge status={d.status} />
                      </div>
                      <p className="mt-1 truncate text-sm font-bold text-[#103B2B]">{d.foodName}</p>
                      <p className="text-xs text-[#5A675E]">
                        <Package className="mr-1 inline h-3.5 w-3.5" />
                        {d.quantity} {d.unit}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-1 text-xs text-[#5A675E]">
                    <p><Clock className="mr-1 inline h-3.5 w-3.5" /> Expires: {formatDateTime(d.bestBefore)}</p>
                    <p><MapPin className="mr-1 inline h-3.5 w-3.5" /> {d.area}</p>
                    <p>NGO: {d.claimedBy ? d.claimedBy.name : 'Awaiting NGO'}</p>
                  </div>
                  <Button variant="outline" size="sm" fullWidth onClick={() => setSelected(d)}>
                    View Details
                  </Button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      <DonationDetailModal
        donation={selected}
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
      />
    </DashboardLayout>
  );
}
