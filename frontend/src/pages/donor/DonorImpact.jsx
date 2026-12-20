import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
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
import { Leaf, Package, Scale, UtensilsCrossed } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/dashboard/StatCard';
import ChartCard from '../../components/dashboard/ChartCard';
import DemoBanner from '../../components/common/DemoBanner';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import { fetchAiInsights } from '../../services/analyticsService';

export default function DonorImpact() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAiInsights();
      setData(res.data);
    } catch (err) {
      setError(err.message || 'Unable to load donor impact.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <DashboardLayout
      role="donor"
      title="Donor Impact Summary"
      breadcrumbs={[{ label: 'Donor Portal', to: '/donor/dashboard' }, { label: 'Impact' }]}
    >
      <div className="space-y-6">
        <DemoBanner compact message="Donor impact figures and charts below are illustrative DEMO DATA." />

        {loading ? (
          <Loader label="Loading donor impact..." />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Total Food Rescued" value="412 kg" trend="+18% demo" icon={Scale} accent />
              <StatCard label="Meals Supported" value="1,030" subtext="Illustrative estimate" icon={UtensilsCrossed} />
              <StatCard label="Completed Donations" value="28" subtext="Sample deliveries" icon={Package} />
              <StatCard label="Est. CO₂e Avoided" value="1.03 t" subtext="Demo calculation" icon={Leaf} />
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <ChartCard
                title="Monthly Food Rescued (Demo)"
                subtitle="Sample kilograms donated over 6 months"
                badge="DEMO"
                className="lg:col-span-7"
              >
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.foodWasteTrends} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5EAE3" vertical={false} />
                      <XAxis dataKey="month" tick={{ fill: '#78847B', fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: '#78847B', fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: '12px', borderColor: '#E5EAE3', fontSize: '12px' }} />
                      <Area type="monotone" dataKey="rescuedKg" name="Rescued (kg)" stroke="#164B35" fill="#EAF2E8" strokeWidth={2.5} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>

              <ChartCard
                title="Category Breakdown"
                subtitle="Share by food type (%)"
                badge="DEMO"
                className="lg:col-span-5"
              >
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.categoryDistribution}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="46%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={3}
                      >
                        {data.categoryDistribution.map((entry) => (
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
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
