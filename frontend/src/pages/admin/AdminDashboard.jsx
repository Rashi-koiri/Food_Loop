import { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Building2,
  CheckCircle2,
  Clock,
  HeartHandshake,
  Package,
  ShieldCheck,
  Users,
} from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/dashboard/StatCard';
import ChartCard from '../../components/dashboard/ChartCard';
import StatusBadge from '../../components/common/StatusBadge';
import DemoBanner from '../../components/common/DemoBanner';
import Button from '../../components/common/Button';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import { fetchAllUsers, toggleUserStatus, verifyNgoUser } from '../../services/ngoService';
import { fetchDonations } from '../../services/donationService';
import { fetchAdminAnalytics } from '../../services/analyticsService';
import { formatDate, formatNumber } from '../../utils/formatters';
import { useToast } from '../../hooks/useToast';

export default function AdminDashboard() {
  const { addToast } = useToast();
  const [section, setSection] = useState('overview');
  const [users, setUsers] = useState([]);
  const [donations, setDonations] = useState([]);
  const [activityData, setActivityData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [uRes, dRes, aRes] = await Promise.all([
        fetchAllUsers(),
        fetchDonations({}),
        fetchAdminAnalytics(),
      ]);
      setUsers(uRes.data);
      setDonations(dRes.data);
      setActivityData(aRes.data.platformActivity);
    } catch (err) {
      setError(err.message || 'Failed to load admin console.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleVerifyNgo = async (userId) => {
    setBusyId(userId);
    try {
      const res = await verifyNgoUser(userId);
      setUsers((prev) => prev.map((u) => (u.id === userId ? res.data : u)));
      addToast('NGO verified locally (demo mode).', 'success');
    } catch (err) {
      addToast(err.message || 'Could not verify NGO.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleStatus = async (userId) => {
    setBusyId(userId);
    try {
      const res = await toggleUserStatus(userId);
      setUsers((prev) => prev.map((u) => (u.id === userId ? res.data : u)));
      addToast('User status updated (demo mode).', 'info');
    } catch (err) {
      addToast(err.message || 'Could not update status.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const donorCount = users.filter((u) => u.role === 'donor').length;
  const ngoCount = users.filter((u) => u.role === 'ngo').length;
  const pendingApprovals = users.filter((u) => u.role === 'ngo' && !u.verified).length;
  const completedCount = donations.filter((d) => d.status === 'completed').length;

  const filteredUsers =
    section === 'donors'
      ? users.filter((u) => u.role === 'donor')
      : section === 'ngos'
        ? users.filter((u) => u.role === 'ngo')
        : section === 'verification'
          ? users.filter((u) => u.role === 'ngo' && !u.verified)
          : users;

  const sectionTitle =
    section.charAt(0).toUpperCase() + section.slice(1);

  return (
    <DashboardLayout
      role="admin"
      title={`Admin · ${sectionTitle}`}
      breadcrumbs={[{ label: 'Admin Console', to: '/admin/dashboard' }, { label: sectionTitle }]}
      activeAdminSection={section}
      onSelectAdminSection={setSection}
    >
      <div className="space-y-6">
        <DemoBanner compact message="All users, NGO verifications, and donation statistics below are sample DEMO records managed in local browser memory." />

        {loading ? (
          <Loader label="Loading admin console..." />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : section === 'settings' ? (
          <div className="fl-card max-w-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#103B2B]">Platform Settings (Demo)</h2>
            <p className="text-xs text-[#5A675E]">
              Configure FoodLoop moderation thresholds and verification defaults when FastAPI is connected.
            </p>
            <Button
              size="sm"
              onClick={() => addToast('Admin settings saved locally (demo).', 'success')}
            >
              Save Admin Defaults
            </Button>
          </div>
        ) : (
          <>
            {/* Overview KPIs */}
            {(section === 'overview' || section === 'reports') && (
              <>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                  <StatCard label="Registered Users" value={formatNumber(users.length)} icon={Users} accent />
                  <StatCard label="Donor Count" value={formatNumber(donorCount)} icon={Building2} />
                  <StatCard label="NGO Count" value={formatNumber(ngoCount)} icon={HeartHandshake} />
                  <StatCard label="Total Donations" value={formatNumber(donations.length)} icon={Package} />
                  <StatCard label="Completed" value={formatNumber(completedCount)} icon={CheckCircle2} />
                  <StatCard label="Pending Verification" value={formatNumber(pendingApprovals)} icon={Clock} />
                </div>

                <ChartCard
                  title="Platform Growth & Activity"
                  subtitle="Sample monthly donors, NGOs, and total donation counts"
                  badge="DEMO DATA"
                >
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={activityData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E5EAE3" vertical={false} />
                        <XAxis dataKey="month" tick={{ fill: '#78847B', fontSize: 12 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: '#78847B', fontSize: 12 }} axisLine={false} tickLine={false} />
                        <Tooltip contentStyle={{ borderRadius: '12px', borderColor: '#E5EAE3', fontSize: '12px' }} />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Bar dataKey="donations" name="Donations" fill="#164B35" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="donors" name="Donors" fill="#2E7650" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="ngos" name="NGOs" fill="#8ABF69" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </ChartCard>
              </>
            )}

            {/* User Management / Verification */}
            {['overview', 'users', 'donors', 'ngos', 'verification'].includes(section) && (
              <div className="fl-card overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5EAE3] px-5 py-4">
                  <div>
                    <h2 className="text-base font-bold text-[#103B2B]">
                      {section === 'verification'
                        ? 'Pending NGO Verifications'
                        : 'User Management & NGO Verification'}
                    </h2>
                    <p className="text-xs text-[#78847B]">
                      {filteredUsers.length} record{filteredUsers.length === 1 ? '' : 's'} shown (demo)
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF2E8] px-3 py-1 text-xs font-semibold text-[#164B35]">
                    <ShieldCheck className="h-3.5 w-3.5" /> {pendingApprovals} pending verification
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[780px] text-left text-sm">
                    <thead className="bg-[#F7F5EC] text-xs font-semibold uppercase tracking-wider text-[#5A675E]">
                      <tr>
                        <th className="px-5 py-3">User / Organization</th>
                        <th className="px-4 py-3">Role</th>
                        <th className="px-4 py-3">City</th>
                        <th className="px-4 py-3">Joined</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-5 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5EAE3]">
                      {filteredUsers.map((u) => (
                        <tr key={u.id} className="hover:bg-[#F7F5EC]/40">
                          <td className="px-5 py-3.5">
                            <p className="font-semibold text-[#202B25]">{u.organizationName || u.name}</p>
                            <p className="text-xs text-[#78847B]">{u.name} · {u.email}</p>
                          </td>
                          <td className="px-4 py-3.5 capitalize text-xs font-semibold text-[#164B35]">
                            {u.role}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-[#5A675E]">{u.city}</td>
                          <td className="px-4 py-3.5 text-xs text-[#5A675E]">{formatDate(u.joinedAt)}</td>
                          <td className="px-4 py-3.5">
                            <StatusBadge
                              status={
                                u.role === 'ngo' && !u.verified ? 'pending_verification' : u.status
                              }
                            />
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="inline-flex items-center gap-2">
                              {u.role === 'ngo' && !u.verified && (
                                <Button
                                  size="sm"
                                  loading={busyId === u.id}
                                  onClick={() => handleVerifyNgo(u.id)}
                                >
                                  Verify NGO
                                </Button>
                              )}
                              {u.role !== 'admin' && (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  disabled={busyId === u.id}
                                  onClick={() => handleToggleStatus(u.id)}
                                >
                                  {u.status === 'suspended' ? 'Activate' : 'Suspend'}
                                </Button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Donation Management */}
            {(section === 'overview' || section === 'donations') && (
              <div className="fl-card overflow-hidden">
                <div className="border-b border-[#E5EAE3] px-5 py-4">
                  <h2 className="text-base font-bold text-[#103B2B]">Donation Management</h2>
                  <p className="text-xs text-[#78847B]">All sample listings across the platform</p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[720px] text-left text-sm">
                    <thead className="bg-[#F7F5EC] text-xs font-semibold uppercase tracking-wider text-[#5A675E]">
                      <tr>
                        <th className="px-5 py-3">ID & Food</th>
                        <th className="px-4 py-3">Donor</th>
                        <th className="px-4 py-3">Quantity</th>
                        <th className="px-4 py-3">Claimed By</th>
                        <th className="px-4 py-3">Area</th>
                        <th className="px-5 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5EAE3]">
                      {donations.map((d) => (
                        <tr key={d.id} className="hover:bg-[#F7F5EC]/40">
                          <td className="px-5 py-3">
                            <p className="font-semibold text-[#202B25]">{d.foodName}</p>
                            <p className="text-xs text-[#78847B]">{d.id} · {d.category}</p>
                          </td>
                          <td className="px-4 py-3 text-xs text-[#5A675E]">{d.donorName}</td>
                          <td className="px-4 py-3 text-xs text-[#202B25] font-medium">
                            {d.quantity} {d.unit}
                          </td>
                          <td className="px-4 py-3 text-xs text-[#5A675E]">
                            {d.claimedBy ? d.claimedBy.name : '—'}
                          </td>
                          <td className="px-4 py-3 text-xs text-[#5A675E]">{d.area}</td>
                          <td className="px-5 py-3">
                            <StatusBadge status={d.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
