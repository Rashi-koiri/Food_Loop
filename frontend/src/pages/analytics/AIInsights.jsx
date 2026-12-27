import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Lightbulb, Sparkles, TrendingDown, Truck, Zap } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import ChartCard from '../../components/dashboard/ChartCard';
import StatCard from '../../components/dashboard/StatCard';
import DemoBanner from '../../components/common/DemoBanner';
import Loader from '../../components/common/Loader';
import ErrorState from '../../components/common/ErrorState';
import NatureBackground from '../../components/backgrounds/NatureBackground';
import { fetchAiInsights, predictUrgency } from '../../services/analyticsService';
import { useAuth } from '../../hooks/useAuth';

export default function AIInsights() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mlForm, setMlForm] = useState({
    food_category: 'cooked_meals',
    quantity: 40,
    hours_until_expiry: 2.5,
    distance_km: 5,
    pickup_hour: 14,
  });
  const [mlResult, setMlResult] = useState(null);
  const [mlLoading, setMlLoading] = useState(false);

  const handlePredict = async (e) => {
    e.preventDefault();
    setMlLoading(true);
    try {
      const res = await predictUrgency({
        ...mlForm,
        quantity: Number(mlForm.quantity),
        hours_until_expiry: Number(mlForm.hours_until_expiry),
        distance_km: Number(mlForm.distance_km),
        pickup_hour: Number(mlForm.pickup_hour),
      });
      setMlResult(res.data);
    } catch {
      setMlResult(null);
    } finally {
      setMlLoading(false);
    }
  };

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetchAiInsights();
      setData(res.data);
    } catch (err) {
      setError(err.message || 'Unable to load demo AI insights.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <DashboardLayout
      role={user?.role === 'ngo' ? 'ngo' : user?.role === 'admin' ? 'admin' : 'donor'}
      title="FoodLoop Intelligence"
      breadcrumbs={[{ label: 'Analytics', to: '/ai-insights' }, { label: 'FoodLoop Intelligence' }]}
    >
      <div className="space-y-6">
        {/* Nature-Inspired Tech Hero Banner */}
        <NatureBackground variant="ai-tech" pattern="nodes" className="rounded-3xl p-6 sm:p-8 shadow-md">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-semibold text-[#8ABF69]">
                <Sparkles className="h-3.5 w-3.5" />
                Intelligence for a More Sustainable Future
              </span>
              <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
                FoodLoop Intelligence
              </h2>
              <p className="max-w-2xl text-sm text-[#d7e6da]">
                Understand food redistribution patterns and discover opportunities to reduce waste.
              </p>
            </div>
            <span className="shrink-0 self-start rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-semibold text-[#FAF9F3]">
              Illustrative Demo Outputs
            </span>
          </div>
        </NatureBackground>

        <DemoBanner message="All charts and AI-generated insight cards on this page are illustrative DEMO insights. They do not represent actual ML model predictions." />

        {loading ? (
          <Loader label="Loading FoodLoop Intelligence..." />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                label="Monthly Food Rescued"
                value="2,610 kg"
                trend="+14% demo"
                icon={Sparkles}
                accent
              />
              <StatCard
                label="Waste Reduction Trend"
                value="-58%"
                subtext="6-month sample curve"
                icon={TrendingDown}
              />
              <StatCard
                label="Median Pickup Time"
                value="35 min"
                subtext="Demo benchmark"
                icon={Truck}
              />
              <StatCard
                label="Redistribution Efficiency"
                value="95%"
                subtext="Illustrative KPI"
                icon={Zap}
              />
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <ChartCard
                title="Food Waste & Donation Trends"
                subtitle="Illustrative 6-month trajectory (kg)"
                badge="ILLUSTRATIVE DEMO"
                className="lg:col-span-7"
              >
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.foodWasteTrends} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                      <defs>
                        <linearGradient id="rescuedGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#164B35" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#164B35" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5EAE3" vertical={false} />
                      <XAxis dataKey="month" tick={{ fill: '#78847B', fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: '#78847B', fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: '12px', borderColor: '#E5EAE3', fontSize: '12px' }} />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Area
                        type="monotone"
                        dataKey="rescuedKg"
                        name="Rescued (kg)"
                        stroke="#164B35"
                        strokeWidth={2.5}
                        fill="url(#rescuedGrad)"
                      />
                      <Area
                        type="monotone"
                        dataKey="wastedKg"
                        name="Expired / Unclaimed (kg)"
                        stroke="#D97706"
                        strokeWidth={2}
                        fill="#FEF3C7"
                        fillOpacity={0.35}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>

              <ChartCard
                title="Food Category Distribution"
                subtitle="Share of sample donations by food type (%)"
                badge="DEMO"
                className="lg:col-span-5"
              >
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.categoryDistribution}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="46%"
                        innerRadius={56}
                        outerRadius={90}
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

            <div className="grid gap-6 lg:grid-cols-12">
              <ChartCard
                title="Redistribution Efficiency"
                subtitle="Weekly sample on-time pickup percentage"
                badge="DEMO"
                className="lg:col-span-6"
              >
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.performance} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5EAE3" vertical={false} />
                      <XAxis dataKey="week" tick={{ fill: '#78847B', fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis domain={[75, 100]} tick={{ fill: '#78847B', fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: '12px', borderColor: '#E5EAE3', fontSize: '12px' }} />
                      <Line
                        type="monotone"
                        dataKey="onTimeRate"
                        name="On-Time (%)"
                        stroke="#2E7650"
                        strokeWidth={3}
                        dot={{ r: 4, fill: '#164B35' }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>

              <ChartCard
                title="Average Pickup Duration"
                subtitle="Minutes from claim to collection (sample)"
                badge="DEMO"
                className="lg:col-span-6"
              >
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.performance} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5EAE3" vertical={false} />
                      <XAxis dataKey="week" tick={{ fill: '#78847B', fontSize: 12 }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fill: '#78847B', fontSize: 12 }} axisLine={false} tickLine={false} />
                      <Tooltip contentStyle={{ borderRadius: '12px', borderColor: '#E5EAE3', fontSize: '12px' }} />
                      <Bar dataKey="avgPickupMin" name="Avg Minutes" fill="#8ABF69" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>
            </div>

            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-[#103B2B]">Illustrative Demo Insights</h2>
                  <p className="text-xs text-[#78847B]">
                    Sample insights previewing future AI/ML integration — not generated by a live model
                  </p>
                </div>
                <span className="rounded-full border border-[#d6e2d3] bg-[#EAF2E8] px-3 py-1 text-[11px] font-semibold text-[#164B35]">
                  Illustrative Demo Insights
                </span>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {data.insights.map((item) => (
                  <article key={item.id} className="fl-card p-5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EAF2E8] text-[#164B35]">
                          <Lightbulb className="h-4.5 w-4.5" />
                        </div>
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2E7650]">
                            {item.category}
                          </p>
                          <h3 className="text-sm font-bold text-[#103B2B]">{item.title}</h3>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-full bg-[#F7F5EC] px-2.5 py-0.5 text-[10px] font-semibold text-[#5A675E] border border-[#E5EAE3]">
                        {item.confidence}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#4E5C53]">{item.summary}</p>
                    <div className="rounded-xl bg-[#EAF2E8]/60 px-3 py-2 text-xs text-[#164B35]">
                      <span className="font-semibold">Suggested Opportunity: </span>
                      {item.action}
                    </div>
                  </article>
                ))}
              </div>
            </section>

            <section className="fl-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-bold text-[#103B2B]">ML Spoilage &amp; Rescue Urgency Predictor</h2>
                  <p className="text-xs text-[#78847B]">
                    Score donation urgency using FoodLoop&apos;s trained RandomForest pipeline (POST /ml/predict-urgency)
                  </p>
                </div>
                <span className="rounded-full border border-[#d6e2d3] bg-[#EAF2E8] px-3 py-1 text-[11px] font-semibold text-[#164B35]">
                  {mlResult?.model_loaded ? 'Live Scikit-Learn Model' : 'Interactive Predictor'}
                </span>
              </div>

              <form onSubmit={handlePredict} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6 items-end">
                <label className="text-xs font-medium text-[#4E5C53] space-y-1">
                  <span>Food Category</span>
                  <select
                    value={mlForm.food_category}
                    onChange={(e) => setMlForm({ ...mlForm, food_category: e.target.value })}
                    className="w-full rounded-xl border border-[#DCE5DC] bg-white px-3 py-2 text-xs text-[#103B2B]"
                  >
                    <option value="cooked_meals">Cooked Meals</option>
                    <option value="produce">Produce</option>
                    <option value="bakery">Bakery</option>
                    <option value="dairy">Dairy</option>
                    <option value="packaged">Packaged</option>
                    <option value="other">Other</option>
                  </select>
                </label>
                <label className="text-xs font-medium text-[#4E5C53] space-y-1">
                  <span>Quantity</span>
                  <input
                    type="number"
                    min="1"
                    value={mlForm.quantity}
                    onChange={(e) => setMlForm({ ...mlForm, quantity: e.target.value })}
                    className="w-full rounded-xl border border-[#DCE5DC] bg-white px-3 py-2 text-xs text-[#103B2B]"
                  />
                </label>
                <label className="text-xs font-medium text-[#4E5C53] space-y-1">
                  <span>Hours to Expiry</span>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    value={mlForm.hours_until_expiry}
                    onChange={(e) => setMlForm({ ...mlForm, hours_until_expiry: e.target.value })}
                    className="w-full rounded-xl border border-[#DCE5DC] bg-white px-3 py-2 text-xs text-[#103B2B]"
                  />
                </label>
                <label className="text-xs font-medium text-[#4E5C53] space-y-1">
                  <span>Distance (km)</span>
                  <input
                    type="number"
                    step="0.5"
                    min="0.1"
                    value={mlForm.distance_km}
                    onChange={(e) => setMlForm({ ...mlForm, distance_km: e.target.value })}
                    className="w-full rounded-xl border border-[#DCE5DC] bg-white px-3 py-2 text-xs text-[#103B2B]"
                  />
                </label>
                <label className="text-xs font-medium text-[#4E5C53] space-y-1">
                  <span>Pickup Hour (0-23)</span>
                  <input
                    type="number"
                    min="0"
                    max="23"
                    value={mlForm.pickup_hour}
                    onChange={(e) => setMlForm({ ...mlForm, pickup_hour: e.target.value })}
                    className="w-full rounded-xl border border-[#DCE5DC] bg-white px-3 py-2 text-xs text-[#103B2B]"
                  />
                </label>
                <button
                  type="submit"
                  disabled={mlLoading}
                  className="rounded-xl bg-[#164B35] px-4 py-2 text-xs font-semibold text-white hover:bg-[#103B2B] transition disabled:opacity-60"
                >
                  {mlLoading ? 'Scoring...' : 'Predict Urgency'}
                </button>
              </form>

              {mlResult && (
                <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#DCE5DC] bg-[#F7F5EC] p-4 text-xs">
                  <div>
                    <span className="text-[#5A675E]">Predicted Urgency: </span>
                    <span className="font-bold uppercase text-[#103B2B]">{mlResult.urgency_level}</span>
                  </div>
                  <div className="flex flex-wrap gap-3 text-[#4E5C53]">
                    {Object.entries(mlResult.probabilities || {}).map(([label, prob]) => (
                      <span key={label} className="rounded-lg bg-white px-2.5 py-1 border border-[#E5EAE3]">
                        {label}: <strong>{(prob * 100).toFixed(1)}%</strong>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
