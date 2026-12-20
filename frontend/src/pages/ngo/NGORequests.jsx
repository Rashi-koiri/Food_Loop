import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Calendar, MapPin, Phone, Search } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import DemoBanner from '../../components/common/DemoBanner';
import StatusBadge from '../../components/common/StatusBadge';
import Button from '../../components/common/Button';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import EmptyState from '../../components/common/EmptyState';
import Modal from '../../components/common/Modal';
import { fetchNgoRequests, updateNgoRequestStatus } from '../../services/ngoService';
import { formatDateTime } from '../../utils/formatters';
import { useToast } from '../../hooks/useToast';

const TABS = [
  { id: 'all', label: 'All Requests' },
  { id: 'pending', label: 'Pending' },
  { id: 'approved', label: 'Approved' },
  { id: 'rejected', label: 'Rejected' },
];

export default function NGORequests() {
  const { addToast } = useToast();
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'completed' ? 'approved' : 'all';

  const [requests, setRequests] = useState([]);
  const [activeTab, setActiveTab] = useState(initialTab);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchNgoRequests();
      setRequests(res.data);
    } catch (err) {
      setError(err.message || 'Unable to load NGO requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAction = async (reqId, nextStatus) => {
    setBusyId(reqId);
    try {
      const res = await updateNgoRequestStatus(reqId, nextStatus);
      setRequests((prev) => prev.map((r) => (r.id === reqId ? res.data : r)));
      setSelected((prev) => (prev?.id === reqId ? res.data : prev));
      addToast(`Request marked as ${nextStatus} (demo).`, 'success');
    } catch (err) {
      addToast(err.message || 'Could not update request.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const filtered = requests.filter((r) => {
    const matchesTab = activeTab === 'all' || r.status === activeTab;
    const matchesSearch =
      !search.trim() ||
      r.foodName.toLowerCase().includes(search.toLowerCase()) ||
      r.donorName.toLowerCase().includes(search.toLowerCase()) ||
      r.id.toLowerCase().includes(search.toLowerCase());
    return matchesTab && matchesSearch;
  });

  return (
    <DashboardLayout
      role="ngo"
      title="My Requests"
      breadcrumbs={[{ label: 'NGO Portal', to: '/ngo/dashboard' }, { label: 'My Requests' }]}
    >
      <div className="space-y-6">
        <DemoBanner compact message="Requests and accept/cancel actions are simulated in local demo memory." />

        {/* Tabs & Search */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-[#E5EAE3] bg-white p-1.5">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(t.id)}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                  activeTab === t.id
                    ? 'bg-[#164B35] text-white'
                    : 'text-[#5A675E] hover:bg-[#EAF2E8]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#78847B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search food, donor, or ID..."
              aria-label="Search requests"
              className="w-full rounded-xl border border-[#E5EAE3] bg-white py-2.5 pl-10 pr-3.5 text-sm focus:border-[#164B35] focus:outline-none"
            />
          </div>
        </div>

        {loading ? (
          <Loader label="Loading your requests..." />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No requests in this category"
            description="Browse Discover Food to claim surplus food listings."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filtered.map((req) => (
              <article key={req.id} className="fl-card p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-bold text-[#78847B]">
                      {req.id} · {req.donationId}
                    </span>
                    <h3 className="mt-1 text-base font-bold text-[#103B2B]">{req.foodName}</h3>
                    <p className="text-xs text-[#5A675E]">
                      {req.category} · <strong>{req.quantity}</strong>
                    </p>
                  </div>
                  <StatusBadge status={req.status} />
                </div>

                <div className="space-y-1.5 rounded-xl bg-[#F4F6F1] p-3.5 text-xs text-[#4E5C53]">
                  <p className="font-semibold text-[#202B25]">{req.donorName}</p>
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#2E7650]" /> {req.pickupAddress}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-[#2E7650]" /> Requested:{' '}
                    {formatDateTime(req.requestedAt)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <Button variant="outline" size="sm" onClick={() => setSelected(req)}>
                    Request Details
                  </Button>
                  {req.status === 'pending' && (
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        loading={busyId === req.id}
                        onClick={() => handleAction(req.id, 'approved')}
                      >
                        Approve (Demo)
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={busyId === req.id}
                        onClick={() => handleAction(req.id, 'rejected')}
                      >
                        Cancel
                      </Button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.foodName || 'Request Details'}
        subtitle={selected ? `${selected.id} · ${selected.donorName}` : ''}
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#78847B]">Status</span>
              <StatusBadge status={selected.status} />
            </div>
            <div className="rounded-xl bg-[#F4F6F1] p-4 space-y-2 text-xs">
              <p><strong>Quantity:</strong> {selected.quantity}</p>
              <p><strong>Pickup Window:</strong> {selected.pickupWindow}</p>
              <p className="flex items-center gap-1">
                <Phone className="h-3.5 w-3.5 text-[#2E7650]" /> {selected.donorPhone}
              </p>
              <p><strong>Notes:</strong> {selected.notes}</p>
            </div>
            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setSelected(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
