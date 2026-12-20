import React, { useState } from 'react';
import {
  CheckCircle2,
  ChefHat,
  Clock,
  Layers,
  Minus,
  PauseCircle,
  PlayCircle,
  Plus,
  QrCode,
  ShoppingBag,
  XCircle,
} from 'lucide-react';
import { useLectureGap } from '../../store/LectureGapContext';
import {
  ALL_HOSTELS,
  getRemainingCapacity,
  getSlotStatus,
  groupOrdersIntoBatches,
} from '../../services/engine';
import { OrderStatusBadge, SlotStatusBadge } from '../../components/StatusBadge';
import type { HostelId } from '../../types';

export const RestaurantDashboard: React.FC = () => {
  const {
    restaurants,
    activeRestaurantId,
    setActiveRestaurantId,
    orders,
    slots,
    updateOrderStatus,
    verifyQRPickup,
    updateSlotConfig,
    updateRestaurantPrepTime,
  } = useLectureGap();

  const [tab, setTab] = useState<'orders' | 'batches' | 'slots'>('orders');
  const [hostelFilter, setHostelFilter] = useState<HostelId | 'ALL'>('ALL');
  const [qrInput, setQrInput] = useState('');

  const restaurant =
    restaurants.find((r) => r.id === activeRestaurantId) ?? restaurants[0];

  const restOrders = orders.filter((o) => o.restaurantId === restaurant.id);
  const filteredRestOrders =
    hostelFilter === 'ALL'
      ? restOrders
      : restOrders.filter((o) => o.studentHostel === hostelFilter);
  const restSlots = slots
    .filter((s) => s.restaurantId === restaurant.id)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const batches = groupOrdersIntoBatches(
    hostelFilter === 'ALL' ? orders : orders.filter((o) => o.studentHostel === hostelFilter),
    restaurant.id
  );

  const incomingCount = restOrders.filter((o) => o.status === 'PLACED').length;
  const preparingCount = restOrders.filter(
    (o) => o.status === 'ACCEPTED' || o.status === 'PREPARING'
  ).length;
  const readyCount = restOrders.filter((o) => o.status === 'READY').length;
  const collectedCount = restOrders.filter((o) => o.status === 'COLLECTED').length;
  const revenue = restOrders
    .filter((o) => o.status !== 'CANCELLED' && o.status !== 'REJECTED')
    .reduce((s, o) => s + o.totalAmount, 0);

  const handleVerifyQR = (e: React.FormEvent) => {
    e.preventDefault();
    if (!qrInput.trim()) return;
    const verified = verifyQRPickup(qrInput, restaurant.id);
    if (verified) setQrInput('');
  };

  return (
    <div className="space-y-6">
      {/* Header & Outlet Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <ChefHat className="h-5 w-5 text-[#FC8019]" />
            <h1 className="font-display text-2xl font-bold text-[#202124]">
              Partner Kitchen Dashboard
            </h1>
          </div>
          <p className="text-sm text-[#777777]">
            Manage scheduled lecture-break batches, slot capacity, and QR pickup verification.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[#777777]">Active Outlet:</span>
          <select
            value={restaurant.id}
            onChange={(e) => setActiveRestaurantId(e.target.value)}
            className="rounded-xl border border-orange-200 bg-white px-3.5 py-2 text-sm font-bold text-[#202124] focus:border-[#FC8019] focus:outline-none"
          >
            {restaurants.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: "Today's Orders", value: restOrders.length, accent: 'text-[#202124]' },
          { label: 'Incoming', value: incomingCount, accent: 'text-amber-600' },
          { label: 'Preparing', value: preparingCount, accent: 'text-[#FC8019]' },
          { label: 'Ready for Pickup', value: readyCount, accent: 'text-[#198754]' },
          { label: 'Collected', value: collectedCount, accent: 'text-slate-600' },
          { label: 'Revenue', value: `₹${revenue}`, accent: 'text-[#202124]' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl bg-white p-4 border border-orange-100 shadow-xs"
          >
            <p className="text-[11px] font-semibold text-[#777777] uppercase">{kpi.label}</p>
            <p className={`font-display text-2xl font-extrabold mt-1 ${kpi.accent}`}>
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* QR Verification Scanner Bar */}
      <form
        onSubmit={handleVerifyQR}
        className="rounded-2xl bg-[#202124] p-4 sm:p-5 text-white flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FC8019] text-white shrink-0">
            <QrCode className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold">QR / Order ID Pickup Verification</p>
            <p className="text-xs text-slate-300">
              Enter Order ID (e.g. LG103) or scan QR token to verify handover & prevent duplicate pickup.
            </p>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <input
            type="text"
            value={qrInput}
            onChange={(e) => setQrInput(e.target.value)}
            placeholder="Order ID or LGQR-..."
            className="rounded-xl bg-white/10 border border-white/20 px-3.5 py-2 text-sm text-white placeholder:text-slate-400 focus:border-[#FC8019] focus:outline-none w-full sm:min-w-[200px]"
          />
          <button
            type="submit"
            className="rounded-xl bg-[#198754] px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            Verify Collection
          </button>
        </div>
      </form>

      {/* Tabs & Hostel Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-orange-100 pb-2">
        <div className="flex items-center gap-2">
          {[
            { id: 'orders' as const, label: 'Order Queue', icon: ShoppingBag },
            { id: 'batches' as const, label: `Campus Batch Preparation (${batches.length})`, icon: Layers },
            { id: 'slots' as const, label: 'Slot & Capacity Control', icon: Clock },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  tab === t.id
                    ? 'bg-[#FC8019] text-white'
                    : 'bg-white text-[#555555] hover:bg-orange-50'
                }`}
              >
                <Icon className="h-4 w-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[#777777]">Filter by Hostel:</span>
          <select
            value={hostelFilter}
            onChange={(e) => setHostelFilter(e.target.value as HostelId | 'ALL')}
            aria-label="Filter orders by hostel"
            className="rounded-xl border border-orange-200 bg-white px-3 py-1.5 text-xs font-bold text-[#202124] focus:border-[#FC8019] focus:outline-none"
          >
            <option value="ALL">All Hostels</option>
            {ALL_HOSTELS.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Tab 1: Order Queue */}
      {tab === 'orders' && (
        <div className="space-y-3">
          {filteredRestOrders.length === 0 ? (
            <div className="rounded-2xl bg-white p-10 text-center border border-orange-100 text-sm text-[#777777]">
              No orders for {restaurant.name} {hostelFilter !== 'ALL' ? `from ${hostelFilter}` : 'yet'}.
            </div>
          ) : (
            filteredRestOrders.map((order) => (
              <div
                key={order.id}
                className="rounded-2xl bg-white p-4 sm:p-5 border border-orange-100 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-extrabold text-[#202124]">
                      {order.id}
                    </span>
                    <OrderStatusBadge status={order.status} />
                    <span className="rounded-lg bg-[#202124] px-2.5 py-0.5 text-xs font-bold text-white">
                      Hostel: {order.studentHostel}
                    </span>
                    <span className="rounded-lg bg-orange-50 px-2.5 py-0.5 text-xs font-bold text-[#E36B09]">
                      {order.slotLabel}
                    </span>
                    <span className="text-xs text-[#777777]">• {order.pickupPointName}</span>
                  </div>
                  <p className="text-xs font-semibold text-[#555555]">
                    Student: <strong className="text-[#202124]">{order.studentName}</strong> ({order.studentHostel}) • Total: <strong>₹{order.totalAmount}</strong> ({order.paymentStatus.replace('_', ' ')})
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {order.items.map((item, idx) => (
                      <span
                        key={idx}
                        className="rounded-lg bg-[#FFF9F4] border border-orange-100 px-2.5 py-1 text-xs font-medium text-[#202124]"
                      >
                        {item.quantity}x {item.name}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {order.status === 'PLACED' && (
                    <>
                      <button
                        type="button"
                        onClick={() => updateOrderStatus(order.id, 'ACCEPTED')}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#198754] px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Accept
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateOrderStatus(order.id, 'REJECTED', 'Kitchen busy for this slot')
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-3.5 py-2 text-xs font-bold text-red-600 hover:bg-red-50 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    </>
                  )}
                  {order.status === 'ACCEPTED' && (
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(order.id, 'PREPARING')}
                      className="rounded-xl bg-[#FC8019] px-4 py-2 text-xs font-bold text-white hover:bg-[#E36B09] cursor-pointer"
                    >
                      Mark as Preparing
                    </button>
                  )}
                  {order.status === 'PREPARING' && (
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(order.id, 'READY')}
                      className="rounded-xl bg-[#198754] px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      Mark as Ready (Generate QR)
                    </button>
                  )}
                  {order.status === 'READY' && (
                    <button
                      type="button"
                      onClick={() => verifyQRPickup(order.id, restaurant.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#202124] px-4 py-2 text-xs font-bold text-white hover:bg-black cursor-pointer"
                    >
                      <QrCode className="h-3.5 w-3.5" /> Verify Collection
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 2: Campus Batch Preparation */}
      {tab === 'batches' && (
        <div className="grid gap-4 md:grid-cols-2">
          {batches.map((batch) => (
            <div
              key={batch.key}
              className="rounded-2xl bg-white p-5 border border-orange-100 shadow-xs space-y-3"
            >
              <div className="flex items-center justify-between">
                <div>
                  <span className="rounded-lg bg-[#FFF3E8] px-2.5 py-1 text-xs font-extrabold text-[#FC8019]">
                    {batch.slotLabel}
                  </span>
                  <h3 className="font-display text-base font-bold text-[#202124] mt-1.5">
                    {batch.pickupPointName}
                  </h3>
                </div>
                <div className="text-right">
                  <p className="text-lg font-extrabold text-[#202124]">{batch.orders.length} Orders</p>
                  <p className="text-xs text-[#777777]">{batch.totalItems} total items</p>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-slate-100">
                {batch.orders.map((o) => (
                  <div
                    key={o.id}
                    className="flex items-center justify-between rounded-xl bg-[#FFF9F4] px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-bold text-[#202124]">{o.id}</span>
                      <span className="text-[#777777] ml-2">
                        {o.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')}
                      </span>
                    </div>
                    <OrderStatusBadge status={o.status} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: Slot & Capacity Management */}
      {tab === 'slots' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-white p-4 border border-orange-100 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-[#202124]">Average Kitchen Prep Estimate</p>
              <p className="text-xs text-[#777777]">Shown to students during Smart Break Selection</p>
            </div>
            <div className="flex items-center gap-2">
              {[4, 6, 8, 12, 16].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => updateRestaurantPrepTime(restaurant.id, m)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                    restaurant.avgPrepTime === m
                      ? 'bg-[#FC8019] text-white'
                      : 'bg-[#FFF9F4] text-[#555555] border border-orange-100'
                  }`}
                >
                  {m} min
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {restSlots.map((slot) => (
              <div
                key={slot.id}
                className="rounded-2xl bg-white p-4 border border-orange-100 shadow-xs space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-[#202124]">{slot.label}</p>
                    <p className="text-xs text-[#777777]">
                      {slot.bookedCount} booked / {slot.capacity} max capacity
                    </p>
                  </div>
                  <SlotStatusBadge
                    status={getSlotStatus(slot)}
                    remaining={getRemainingCapacity(slot)}
                  />
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-[#555555]">Capacity:</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateSlotConfig(slot.id, {
                          capacity: Math.max(slot.bookedCount, slot.capacity - 1),
                        })
                      }
                      className="rounded-lg border border-slate-200 p-1 hover:bg-slate-50 cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="text-xs font-bold w-6 text-center">{slot.capacity}</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateSlotConfig(slot.id, { capacity: slot.capacity + 1 })
                      }
                      className="rounded-lg border border-slate-200 p-1 hover:bg-slate-50 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => updateSlotConfig(slot.id, { paused: !slot.paused })}
                    className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold cursor-pointer ${
                      slot.paused
                        ? 'bg-emerald-50 text-[#198754]'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {slot.paused ? (
                      <>
                        <PlayCircle className="h-3.5 w-3.5" /> Resume Slot
                      </>
                    ) : (
                      <>
                        <PauseCircle className="h-3.5 w-3.5" /> Pause Slot
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
