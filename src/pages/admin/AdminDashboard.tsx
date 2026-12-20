import React, { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  AreaChart,
  Area,
  Cell,
} from 'recharts';
import {
  Activity,
  Building2,
  Flame,
  MapPin,
  Plus,
  ShieldCheck,
  TrendingUp,
  Pencil,
  Check,
} from 'lucide-react';
import { useLectureGap } from '../../store/LectureGapContext';
import { computeAnalytics } from '../../services/engine';
import type { HostelId } from '../../types';

export const AdminDashboard: React.FC = () => {
  const {
    orders,
    slots,
    restaurants,
    menuItems,
    campuses,
    selectedCampusId,
    toggleRestaurantActive,
    addRestaurant,
    addPickupPoint,
    updatePickupPoint,
  } = useLectureGap();

  const analytics = useMemo(
    () => computeAnalytics(orders, slots, restaurants, menuItems),
    [orders, slots, restaurants, menuItems]
  );

  const [newRestName, setNewRestName] = useState('');
  const [newRestPrep, setNewRestPrep] = useState(7);
  const [newPPName, setNewPPName] = useState('');
  const [newPPZone, setNewPPZone] = useState('Academic Block');
  const [newPPHostelGroup, setNewPPHostelGroup] = useState<'ALL' | 'BOYS' | 'GIRLS'>('ALL');
  const [editingPPId, setEditingPPId] = useState<string | null>(null);
  const [editingPPName, setEditingPPName] = useState('');

  const campus = campuses.find((c) => c.id === selectedCampusId) ?? campuses[0];

  const handleAddRest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRestName.trim()) return;
    addRestaurant({
      name: newRestName.trim(),
      tagline: 'Fresh campus meals on your break schedule',
      description: 'Newly onboarded LectureGap campus partner.',
      campusId: campus.id,
      image: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
      avgPrepTime: newRestPrep,
      capacityPerSlot: 10,
      active: true,
      cuisines: ['Snacks', 'Beverages'],
      pickupPointIds: [campus.pickupPoints[0]?.id ?? 'pp-lhc'],
    });
    setNewRestName('');
  };

  const handleAddPP = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPPName.trim()) return;
    const hostels: HostelId[] | undefined =
      newPPHostelGroup === 'BOYS'
        ? ['B1', 'B2', 'B3', 'B4', 'B5', 'B6', 'B7', 'B8']
        : newPPHostelGroup === 'GIRLS'
        ? ['GH1', 'GH2', 'Special Block']
        : undefined;
    addPickupPoint(
      campus.id,
      newPPName.trim(),
      newPPZone,
      3,
      'Campus pickup point.',
      hostels
    );
    setNewPPName('');
  };

  const getHeatColor = (util: number, paused: boolean) => {
    if (util < 0) return 'bg-slate-50 text-slate-400 border-slate-100';
    if (paused) return 'bg-slate-100 text-slate-500 border-slate-200';
    if (util >= 85) return 'bg-red-500 text-white border-red-600';
    if (util >= 60) return 'bg-[#FC8019] text-white border-[#E36B09]';
    if (util >= 35) return 'bg-amber-100 text-amber-900 border-amber-200';
    return 'bg-emerald-50 text-[#198754] border-emerald-200';
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#FC8019]" />
            <h1 className="font-display text-2xl font-bold text-[#202124]">
              Campus Operations & Swiggy BI
            </h1>
          </div>
          <p className="text-sm text-[#777777]">
            Live operational telemetry for {campus.name}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 border border-orange-200 px-3 py-1 text-xs font-bold text-[#FC8019]">
          <Activity className="h-3.5 w-3.5" /> Live Synced Metrics
        </span>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        {[
          { label: 'Students', value: analytics.totalStudents },
          { label: 'Active Outlets', value: analytics.activeRestaurants },
          { label: 'Total Orders', value: analytics.totalOrders },
          { label: 'Completed', value: analytics.completedOrders },
          { label: 'Avg Order Value', value: `₹${analytics.averageOrderValue}` },
          { label: 'Slot Utilization', value: `${analytics.slotUtilizationPct}%` },
          { label: 'On-Time Pickup', value: `${analytics.onTimePickupRate}%` },
          { label: 'Repeat Rate', value: `${analytics.repeatOrderRate}%` },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl bg-white p-3.5 border border-orange-100 shadow-xs"
          >
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#777777]">
              {kpi.label}
            </p>
            <p className="font-display text-xl font-extrabold text-[#202124] mt-1">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Priority Feature: Live Campus Demand Heatmap */}
      <section className="rounded-3xl bg-white p-5 sm:p-6 border border-orange-100 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#202124] flex items-center gap-2">
              <Flame className="h-5 w-5 text-[#FC8019]" />
              Live Campus Demand Heatmap
            </h2>
            <p className="text-xs text-[#777777]">
              Real-time slot capacity saturation across campus outlets — helps Swiggy Ops spot bottlenecks and balance kitchen load.
            </p>
          </div>
          <div className="flex items-center gap-2 text-[11px] font-semibold">
            <span className="rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[#198754]">
              &lt;35% Low
            </span>
            <span className="rounded-md bg-amber-100 border border-amber-200 px-2 py-0.5 text-amber-900">
              35–59% Moderate
            </span>
            <span className="rounded-md bg-[#FC8019] px-2 py-0.5 text-white">
              60–84% High
            </span>
            <span className="rounded-md bg-red-500 px-2 py-0.5 text-white">
              85%+ Peak
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr>
                <th className="py-2 pr-4 text-xs font-bold text-[#777777] uppercase">
                  Campus Outlet
                </th>
                {analytics.heatmapTimeLabels.map((tl) => (
                  <th
                    key={tl.startTime}
                    className="py-2 px-2 text-center text-xs font-bold text-[#202124]"
                  >
                    {tl.startTime}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {analytics.heatmapRows.map((row) => (
                <tr key={row.restaurantId}>
                  <td className="py-2.5 pr-4 text-sm font-bold text-[#202124]">
                    {row.restaurantName}
                  </td>
                  {row.cells.map((cell, idx) => (
                    <td key={idx} className="p-1.5">
                      <div
                        title={
                          cell.utilization >= 0
                            ? `${row.restaurantName} @ ${cell.timeLabel}: ${cell.booked}/${cell.capacity} booked (${cell.utilization}%)`
                            : 'No slot configured'
                        }
                        className={`rounded-xl border px-2 py-2 text-center transition-transform hover:scale-105 ${getHeatColor(
                          cell.utilization,
                          cell.paused
                        )}`}
                      >
                        {cell.utilization < 0 ? (
                          <span className="text-[11px]">—</span>
                        ) : cell.paused ? (
                          <span className="text-[11px] font-bold">PAUSED</span>
                        ) : (
                          <>
                            <p className="text-xs font-extrabold">{cell.utilization}%</p>
                            <p className="text-[10px] opacity-90">
                              {cell.booked}/{cell.capacity}
                            </p>
                          </>
                        )}
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Charts Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl bg-white p-5 border border-orange-100 shadow-xs space-y-3">
          <h3 className="font-display text-base font-bold text-[#202124]">
            Pickup Slot Utilization (%)
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.slotUtilizationSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3E8DF" />
                <XAxis dataKey="slot" tick={{ fontSize: 12 }} />
                <YAxis unit="%" tick={{ fontSize: 12 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="utilization"
                  stroke="#FC8019"
                  fill="#FFF3E8"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-orange-100 shadow-xs space-y-3">
          <h3 className="font-display text-base font-bold text-[#202124]">
            Orders per Campus Restaurant
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.ordersPerRestaurant}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3E8DF" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="orders" radius={[8, 8, 0, 0]}>
                  {analytics.ordersPerRestaurant.map((_, i) => (
                    <Cell key={i} fill={i % 2 === 0 ? '#FC8019' : '#202124'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-orange-100 shadow-xs space-y-3">
          <h3 className="font-display text-base font-bold text-[#202124]">
            Orders by Break Hour
          </h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.ordersByHour}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F3E8DF" />
                <XAxis dataKey="hour" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="orders" fill="#198754" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 border border-orange-100 shadow-xs space-y-3">
          <h3 className="font-display text-base font-bold text-[#202124]">
            Popular Food Categories
          </h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.popularCategories} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#F3E8DF" />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12 }} />
                <YAxis dataKey="category" type="category" width={110} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#FC8019" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* VIT Bhopal Hostel-Wise Analytics */}
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-[#202124] flex items-center gap-2">
              <Building2 className="h-5 w-5 text-[#FC8019]" />
              VIT Bhopal Hostel-Wise Analytics
            </h2>
            <p className="text-xs text-[#777777]">
              Demand distribution, popular items, and slot utilization across B1–B8, GH1, GH2 &amp; Special Block
            </p>
          </div>
        </div>

        {/* Hostel Demand Distribution Cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          {analytics.hostelDemandDistribution.map((dist) => (
            <div
              key={dist.group}
              className="rounded-2xl bg-white p-4 border border-orange-100 shadow-xs"
            >
              <p className="text-xs font-bold text-[#777777] uppercase">{dist.group}</p>
              <div className="flex items-baseline justify-between mt-2">
                <span className="font-display text-2xl font-extrabold text-[#202124]">
                  {dist.orders} orders
                </span>
                <span className="text-sm font-bold text-[#FC8019]">₹{dist.revenue}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Total Orders per Hostel */}
          <div className="rounded-2xl bg-white p-5 border border-orange-100 shadow-xs space-y-3">
            <h3 className="font-display text-base font-bold text-[#202124]">
              Total Orders per Hostel
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.ordersPerHostel}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F3E8DF" />
                  <XAxis dataKey="hostel" tick={{ fontSize: 10 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="orders" fill="#FC8019" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Orders by Pickup Time and Hostel */}
          <div className="rounded-2xl bg-white p-5 border border-orange-100 shadow-xs space-y-3">
            <h3 className="font-display text-base font-bold text-[#202124]">
              Orders by Pickup Time &amp; Hostel Group
            </h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.ordersByTimeAndHostel}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F3E8DF" />
                  <XAxis dataKey="time" tick={{ fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="boysOrders" name="Boys' Hostels (B1–B8)" stackId="a" fill="#202124" />
                  <Bar dataKey="girlsOrders" name="Girls' Hostels (GH1/GH2/Special)" stackId="a" fill="#FC8019" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Most Popular Food Items & Slot Utilization per Hostel */}
        <div className="rounded-2xl bg-white p-5 border border-orange-100 shadow-xs space-y-3">
          <h3 className="font-display text-base font-bold text-[#202124]">
            Most Popular Items &amp; Slot Utilization per Hostel
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-orange-100 text-[#777777] uppercase">
                  <th className="py-2 pr-4">Hostel</th>
                  <th className="py-2 px-3">Total Orders</th>
                  <th className="py-2 px-3">Most Popular Item</th>
                  <th className="py-2 px-3">Demand Share</th>
                  <th className="py-2 pl-3">Slot Utilization</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analytics.popularItemsByHostel.map((row) => {
                  const share =
                    analytics.ordersPerHostel.find((h) => h.hostel === row.hostel)?.sharePct ?? 0;
                  const util =
                    analytics.hostelSlotUtilization.find((h) => h.hostel === row.hostel)
                      ?.utilizationPct ?? 0;
                  return (
                    <tr key={row.hostel} className="hover:bg-[#FFF9F4]">
                      <td className="py-2.5 pr-4 font-bold text-[#202124]">{row.hostel}</td>
                      <td className="py-2.5 px-3 font-semibold">{row.totalOrders}</td>
                      <td className="py-2.5 px-3">
                        <span className="font-semibold text-[#202124]">{row.topItem}</span>
                        {row.itemCount > 0 && (
                          <span className="text-[#777777] ml-1">({row.itemCount} ordered)</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-[#FC8019]">{share}%</td>
                      <td className="py-2.5 pl-3 font-semibold text-[#198754]">{util}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Operations Management */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Participating Restaurants */}
        <div className="rounded-2xl bg-white p-5 border border-orange-100 shadow-xs space-y-4">
          <h3 className="font-display text-base font-bold flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[#FC8019]" />
            Manage Campus Restaurants
          </h3>
          <div className="space-y-2">
            {restaurants.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between rounded-xl bg-[#FFF9F4] px-3.5 py-2.5 border border-orange-100"
              >
                <div>
                  <p className="text-sm font-bold text-[#202124]">{r.name}</p>
                  <p className="text-xs text-[#777777]">~{r.avgPrepTime}m prep • {r.capacityPerSlot}/slot</p>
                </div>
                <button
                  type="button"
                  onClick={() => toggleRestaurantActive(r.id)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    r.active
                      ? 'bg-emerald-50 text-[#198754]'
                      : 'bg-red-50 text-red-600'
                  }`}
                >
                  {r.active ? 'Active' : 'Inactive'}
                </button>
              </div>
            ))}
          </div>
          <form onSubmit={handleAddRest} className="flex gap-2 pt-2">
            <input
              type="text"
              placeholder="New outlet name..."
              value={newRestName}
              onChange={(e) => setNewRestName(e.target.value)}
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <input
              type="number"
              min={2}
              max={30}
              value={newRestPrep}
              onChange={(e) => setNewRestPrep(Number(e.target.value))}
              className="w-16 rounded-xl border border-slate-200 px-2 py-2 text-xs"
              title="Avg prep mins"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-[#FC8019] px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </form>
        </div>

        {/* Campus Pickup Points (Editable Demo Locations) */}
        <div className="rounded-2xl bg-white p-5 border border-orange-100 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#FC8019]" />
              Manage Campus Pickup Points ({campus.shortName})
            </h3>
            <span className="text-[11px] font-semibold text-[#777777]">Editable Locations</span>
          </div>
          <div className="space-y-2">
            {campus.pickupPoints.map((pp) => {
              const isEditing = editingPPId === pp.id;
              return (
                <div
                  key={pp.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#FFF9F4] px-3.5 py-2.5 border border-orange-100"
                >
                  <div className="flex-1 min-w-0">
                    {isEditing ? (
                      <input
                        type="text"
                        value={editingPPName}
                        onChange={(e) => setEditingPPName(e.target.value)}
                        className="w-full rounded-lg border border-orange-300 bg-white px-2.5 py-1 text-xs font-bold"
                      />
                    ) : (
                      <p className="text-sm font-bold text-[#202124] truncate">{pp.name}</p>
                    )}
                    <p className="text-xs text-[#777777]">
                      {pp.zone} • Hostels: {pp.hostels ? pp.hostels.join(', ') : 'All Hostels'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {isEditing ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (editingPPName.trim()) {
                            updatePickupPoint(campus.id, pp.id, {
                              name: editingPPName.trim(),
                              shortName: editingPPName.trim().split(' ').slice(0, 3).join(' '),
                            });
                          }
                          setEditingPPId(null);
                        }}
                        className="rounded-lg bg-[#198754] p-1.5 text-white cursor-pointer"
                        title="Save pickup point"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPPId(pp.id);
                          setEditingPPName(pp.name);
                        }}
                        className="rounded-lg border border-slate-200 bg-white p-1.5 text-[#555555] hover:text-[#FC8019] cursor-pointer"
                        title="Edit pickup point name"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    )}
                    <span className="text-xs font-bold text-[#198754]">Active</span>
                  </div>
                </div>
              );
            })}
          </div>
          <form onSubmit={handleAddPP} className="flex flex-wrap gap-2 pt-2">
            <input
              type="text"
              placeholder="New pickup point..."
              value={newPPName}
              onChange={(e) => setNewPPName(e.target.value)}
              className="flex-1 min-w-[160px] rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <select
              value={newPPHostelGroup}
              onChange={(e) => setNewPPHostelGroup(e.target.value as 'ALL' | 'BOYS' | 'GIRLS')}
              className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
            >
              <option value="ALL">All Hostels</option>
              <option value="BOYS">Boys&apos; (B1–B8)</option>
              <option value="GIRLS">Girls&apos; (GH1/GH2/Special)</option>
            </select>
            <input
              type="text"
              placeholder="Zone"
              value={newPPZone}
              onChange={(e) => setNewPPZone(e.target.value)}
              className="w-28 rounded-xl border border-slate-200 px-2.5 py-2 text-xs"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 rounded-xl bg-[#202124] px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" /> Add
            </button>
          </form>
        </div>
      </div>

      {/* How LectureGap Creates Value */}
      <section className="rounded-3xl bg-[#202124] p-6 sm:p-8 text-white space-y-4">
        <div className="flex items-center gap-2 text-[#FC8019] text-xs font-bold uppercase tracking-wider">
          <TrendingUp className="h-4 w-4" />
          Campus Operations • Strategic Value
        </div>
        <h2 className="font-display text-2xl font-extrabold">How LectureGap Creates Value</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 pt-2">
          {[
            {
              title: 'Predictable Batch Demand',
              desc: 'Orders are grouped into 15-minute pickup batches, eliminating chaotic walk-in spikes for campus kitchens.',
            },
            {
              title: 'Zero Delivery Fleet Cost',
              desc: 'Students collect from centralized campus pickup racks, unlocking high-margin campus micro-orders (₹50–₹120).',
            },
            {
              title: 'Higher Ordering Frequency',
              desc: 'Solving the 15-minute break bottleneck turns skipped meals into repeat daily campus habits.',
            },
            {
              title: 'Multi-Campus Scalability',
              desc: 'Plug-and-play timetable & pickup-zone model scales across 500+ engineering & university campuses.',
            },
          ].map((card) => (
            <div key={card.title} className="rounded-2xl bg-white/10 p-4 border border-white/10">
              <h3 className="font-display text-sm font-bold text-[#FC8019]">{card.title}</h3>
              <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{card.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
