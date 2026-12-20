import { useEffect, useState } from 'react';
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
import { CheckCircle2, Printer, Scale, UtensilsCrossed } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/dashboard/StatCard';
import ChartCard from '../../components/dashboard/ChartCard';
import DemoBanner from '../../components/common/DemoBanner';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import { fetchAiInsights } from '../../services/analyticsService';
import { fetchDonations } from '../../services/donationService';
import { formatDateTime } from '../../utils/formatters';

export default function ImpactReports() {
  const [analytics, setAnalytics] = useState(null);
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [anaRes, donRes] = await Promise.all([
        fetchAiInsights(),
        fetchDonations({}),
      ]);
      setAnalytics(anaRes.data);
      setDonations(donRes.data);
    } catch (err) {
      setError(err.message || 'Unable to load impact report.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <DashboardLayout
      role="ngo"
      title="Impact Reports"
      breadcrumbs={[{ label: 'NGO Portal', to: '/ngo/dashboard' }, { label: 'Impact Reports' }]}
      actions={
        <Button size="sm" variant="outline" icon={Printer} onClick={() => window.print()}>
          Print Report
        </Button>
      }
    >
      <div className="space-y-6">
        <DemoBanner compact message="All impact totals, monthly charts, and redistribution history below are illustrative DEMO figures." />

        {loading ? (
          <Loader label="Generating demo impact report..." />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard
                label="Total Food Redistributed"
                value="2,610 kg"
                trend="+14% demo"
                icon={Scale}
                accent
              />
              <StatCard
                label="Meals Supported"
                value="6,420"
                subtext="Illustrative total"
                icon={UtensilsCrossed}
              />
              <StatCard
                label="Successful Pickups"
                value="148"
                subtext="95% on-time rate (demo)"
                icon={CheckCircle2}
              />
              <StatCard
                label="Active Donor Partners"
                value="24"
                subtext="Bengaluru sample network"
                icon={CheckCircle2}
              />
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <ChartCard
                title="Monthly Impact (kg Rescued)"
                subtitle="6-month sample redistribution volume"
                badge="DEMO"
                className="lg:col-span-7"
              >
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.foodWasteTrends} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5EAE3" vertical={false} />
                      <XAxis dataKey="month" tick={{ fill: '#78847B', fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: '#78847B', fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: '12px', borderColor: '#E5EAE3', fontSize: '12px' }} />
                      <Bar dataKey="rescuedKg" name="Redistributed (kg)" fill="#164B35" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>

              <ChartCard
                title="Food Category Breakdown"
                subtitle="Share by category (%)"
                badge="DEMO"
                className="lg:col-span-5"
              >
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={analytics.categoryDistribution}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="46%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={3}
                      >
                        {analytics.categoryDistribution.map((entry) => (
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

            <div className="fl-card overflow-hidden">
              <div className="border-b border-[#E5EAE3] px-5 py-4">
                <h2 className="text-base font-bold text-[#103B2B]">Redistribution History (Demo)</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead className="bg-[#F7F5EC] text-xs font-semibold uppercase tracking-wider text-[#5A675E]">
                    <tr>
                      <th className="px-5 py-3">Donation</th>
                      <th className="px-4 py-3">Donor</th>
                      <th className="px-4 py-3">Quantity</th>
                      <th className="px-4 py-3">Est. Meals</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-5 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EAE3]">
                    {donations.map((d) => (
                      <tr key={d.id}>
                        <td className="px-5 py-3 font-semibold text-[#202B25]">{d.foodName}</td>
                        <td className="px-4 py-3 text-xs text-[#5A675E]">{d.donorName}</td>
                        <td className="px-4 py-3 text-xs">{d.quantity} {d.unit}</td>
                        <td className="px-4 py-3 text-xs">{d.estimatedMeals}</td>
                        <td className="px-4 py-3 text-xs text-[#5A675E]">{formatDateTime(d.preparedAt)}</td>
                        <td className="px-5 py-3"><StatusBadge status={d.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
