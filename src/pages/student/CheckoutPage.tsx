import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useLectureGap } from '../../store/LectureGapContext';
import {
  calculateOrderTotals,
  getPickupPointsForHostel,
  getRemainingCapacity,
  getSlotDurationMinutes,
  getSlotStatus,
  recommendBestSlot,
} from '../../services/engine';
import type { PaymentMethod } from '../../types';
import { SlotStatusBadge, VegIndicator } from '../../components/StatusBadge';

export const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    cart,
    updateCartQuantity,
    clearCart,
    restaurants,
    slots,
    campuses,
    selectedCampusId,
    preferredPickupPointId,
    studentHostel,
    selectedSlotId,
    setSelectedSlotId,
    placeOrder,
  } = useLectureGap();

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI_SIMULATED');
  const campus = campuses.find((c) => c.id === selectedCampusId) ?? campuses[0];
  const hostelPickupPoints = useMemo(
    () => getPickupPointsForHostel(campus, studentHostel ?? undefined),
    [campus, studentHostel]
  );
  const [selectedPickupPointId, setSelectedPickupPointId] = useState<string>(
    hostelPickupPoints.find((p) => p.id === preferredPickupPointId)?.id ??
      hostelPickupPoints[0]?.id ??
      campus.pickupPoints[0]?.id
  );

  const restaurantId = cart[0]?.menuItem.restaurantId;
  const restaurant = restaurants.find((r) => r.id === restaurantId);

  const maxPrepTime = useMemo(
    () => Math.max(...cart.map((c) => c.menuItem.preparationTime), 5),
    [cart]
  );

  const restaurantSlots = useMemo(
    () =>
      slots
        .filter((s) => s.restaurantId === restaurantId)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [slots, restaurantId]
  );

  const recommendedSlot = useMemo(
    () => (restaurantId ? recommendBestSlot(slots, restaurantId, maxPrepTime) : undefined),
    [slots, restaurantId, maxPrepTime]
  );

  const activeSlot =
    restaurantSlots.find((s) => s.id === selectedSlotId && getSlotStatus(s) === 'OPEN') ??
    recommendedSlot;

  const totals = calculateOrderTotals(
    cart.map((c) => ({
      menuItemId: c.menuItem.id,
      name: c.menuItem.name,
      price: c.menuItem.price,
      quantity: c.quantity,
      preparationTime: c.menuItem.preparationTime,
      isVeg: c.menuItem.isVeg,
    }))
  );

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-xl rounded-3xl bg-white p-10 text-center border border-orange-100 shadow-xs space-y-4">
        <h1 className="font-display text-2xl font-bold text-[#202124]">Your Break Cart is Empty</h1>
        <p className="text-sm text-[#777777]">
          Browse campus restaurants and add quick meals for your next lecture break.
        </p>
        <Link
          to="/student/restaurants"
          className="inline-flex items-center justify-center rounded-2xl bg-[#FC8019] px-6 py-3 text-sm font-bold text-white hover:bg-[#E36B09]"
        >
          Browse Campus Outlets
        </Link>
      </div>
    );
  }

  const handleConfirm = () => {
    if (!activeSlot) return;
    const order = placeOrder(activeSlot.id, paymentMethod, selectedPickupPointId);
    if (order) {
      navigate(`/student/orders/${order.id}`);
    }
  };

  const activeSlotPP =
    campus.pickupPoints.find((p) => p.id === selectedPickupPointId) ??
    campus.pickupPoints.find((p) => p.id === activeSlot?.pickupPointId);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#202124]">
            Smart Break Checkout
          </h1>
          <p className="text-sm text-[#777777]">
            Ordering from <strong className="text-[#202124]">{restaurant?.name}</strong> • Max prep time: {maxPrepTime} mins
          </p>
        </div>
        <button
          type="button"
          onClick={clearCart}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:underline cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" /> Clear Cart
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Smart Break Selection & Cart Items */}
        <div className="lg:col-span-7 space-y-6">
          {/* Smart Break Selection */}
          <div className="rounded-2xl bg-white p-5 border border-orange-100 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#FC8019]" />
                1. Choose Your Lecture Break Slot
              </h2>
              {recommendedSlot && (
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-bold text-[#E36B09]">
                  <Sparkles className="h-3 w-3" /> Smart Match Ready
                </span>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {restaurantSlots.map((slot) => {
                const status = getSlotStatus(slot);
                const rem = getRemainingCapacity(slot);
                const disabled = status !== 'OPEN';
                const selected = activeSlot?.id === slot.id;
                const isRecommended = recommendedSlot?.id === slot.id;
                const duration = getSlotDurationMinutes(slot);
                const pp = campus.pickupPoints.find((p) => p.id === slot.pickupPointId);

                return (
                  <button
                    key={slot.id}
                    type="button"
                    disabled={disabled}
                    onClick={() => setSelectedSlotId(slot.id)}
                    className={`relative rounded-2xl border p-3.5 text-left transition-all ${
                      disabled
                        ? 'bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed'
                        : selected
                        ? 'bg-[#FFF3E8] border-[#FC8019] ring-2 ring-[#FC8019]/20 cursor-pointer'
                        : 'bg-white border-orange-100 hover:border-[#FC8019] cursor-pointer'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#202124]">{slot.label}</span>
                      <SlotStatusBadge status={status} remaining={rem} />
                    </div>
                    <p className="text-xs text-[#777777] mt-1 flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-[#FC8019]" />
                      {pp?.shortName ?? 'Campus Pickup'}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-[11px]">
                      <span className="text-[#555555]">
                        {slot.bookedCount}/{slot.capacity} booked
                      </span>
                      {isRecommended && status === 'OPEN' && (
                        <span className="font-bold text-[#198754]">Best Fit</span>
                      )}
                    </div>
                    {!disabled && duration < maxPrepTime && (
                      <p className="mt-1.5 text-[11px] font-medium text-[#B77900] flex items-center gap-1">
                        <AlertTriangle className="h-3 w-3" /> Tight window for {maxPrepTime}m prep
                      </p>
                    )}
                  </button>
                );
              })}
            </div>

            {activeSlot ? (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-center gap-2.5 text-xs text-[#198754] font-semibold">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>
                  Your food can be ready before your next lecture ({activeSlot.label} at{' '}
                  {activeSlotPP?.name}).
                </span>
              </div>
            ) : (
              <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 font-semibold">
                All slots for this restaurant are currently full or paused. Try another outlet or wait for the next slot.
              </div>
            )}
          </div>

          {/* Hostel-Specific Pickup Location Selection */}
          <div className="rounded-2xl bg-white p-5 border border-orange-100 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#FC8019]" />
                2. Confirm Hostel &amp; Pickup Point
              </h2>
              <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-bold text-[#E36B09]">
                Hostel: {studentHostel ?? 'Not Selected'}
              </span>
            </div>
            <p className="text-xs text-[#777777]">
              Showing pickup locations associated with your hostel ({studentHostel ?? 'All'}).
            </p>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {hostelPickupPoints.map((pp) => {
                const chosen = selectedPickupPointId === pp.id;
                return (
                  <button
                    key={pp.id}
                    type="button"
                    onClick={() => setSelectedPickupPointId(pp.id)}
                    className={`rounded-xl border p-3 text-left transition-all cursor-pointer ${
                      chosen
                        ? 'border-[#FC8019] bg-[#FFF3E8] ring-1 ring-[#FC8019]'
                        : 'border-slate-200 bg-white hover:border-orange-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#202124]">{pp.shortName}</span>
                      {chosen && <CheckCircle2 className="h-4 w-4 text-[#FC8019]" />}
                    </div>
                    <p className="text-[11px] text-[#777777] mt-0.5">{pp.zone} • {pp.walkingMinutes} min walk</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cart Items */}
          <div className="rounded-2xl bg-white p-5 border border-orange-100 shadow-xs space-y-3">
            <h2 className="font-display text-base font-bold">3. Review Items</h2>
            {cart.map(({ menuItem, quantity }) => (
              <div
                key={menuItem.id}
                className="flex items-center justify-between py-2.5 border-b border-slate-100 last:border-0"
              >
                <div className="flex items-center gap-3">
                  <VegIndicator isVeg={menuItem.isVeg} />
                  <div>
                    <p className="text-sm font-bold text-[#202124]">{menuItem.name}</p>
                    <p className="text-xs text-[#777777]">
                      ₹{menuItem.price} • {menuItem.preparationTime} min prep
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2 rounded-xl border border-orange-200 bg-[#FFF9F4] px-2 py-1">
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(menuItem.id, -1)}
                      className="p-1 text-[#FC8019] cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="text-xs font-bold min-w-[16px] text-center">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateCartQuantity(menuItem.id, 1)}
                      className="p-1 text-[#FC8019] cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <span className="text-sm font-bold text-[#202124] min-w-[48px] text-right">
                    ₹{menuItem.price * quantity}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Payment & Bill Summary */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl bg-white p-5 border border-orange-100 shadow-xs space-y-4">
            <h2 className="font-display text-base font-bold flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-[#FC8019]" />
              3. Payment Method
            </h2>
            <div className="space-y-2">
              {[
                { id: 'UPI_SIMULATED' as const, label: 'UPI', desc: 'Instant UPI confirmation' },
                { id: 'CASH_ON_PICKUP' as const, label: 'Cash on Pickup', desc: 'Pay at campus pickup counter' },
                { id: 'DEMO_PAY' as const, label: 'Swiggy Pay', desc: 'One-tap campus checkout' },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id)}
                  className={`w-full rounded-xl border p-3 text-left transition-all cursor-pointer ${
                    paymentMethod === m.id
                      ? 'border-[#FC8019] bg-[#FFF3E8]'
                      : 'border-slate-200 hover:border-orange-200'
                  }`}
                >
                  <p className="text-sm font-bold text-[#202124]">{m.label}</p>
                  <p className="text-xs text-[#777777]">{m.desc}</p>
                </button>
              ))}
            </div>

            <div className="rounded-xl bg-slate-50 p-3 flex items-start gap-2 text-[11px] text-[#555555]">
              <ShieldCheck className="h-4 w-4 text-[#198754] shrink-0 mt-0.5" />
              <span>
                Instant campus order confirmation — pay online or at pickup.
              </span>
            </div>

            {/* Bill Breakdown */}
            <div className="border-t border-slate-100 pt-4 space-y-2 text-sm">
              <div className="flex justify-between text-[#555555]">
                <span>Item Total</span>
                <span>₹{totals.subtotal}</span>
              </div>
              {totals.discount > 0 && (
                <div className="flex justify-between text-[#198754] font-semibold">
                  <span>Campus Break Discount</span>
                  <span>-₹{totals.discount}</span>
                </div>
              )}
              <div className="flex justify-between text-[#555555]">
                <span>Scheduled Batch Fee</span>
                <span>₹{totals.platformFee}</span>
              </div>
              <div className="flex justify-between text-[#555555]">
                <span>Taxes (5% GST)</span>
                <span>₹{totals.taxes}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-extrabold text-[#202124]">
                <span>To Pay</span>
                <span>₹{totals.totalAmount}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={!activeSlot}
              onClick={handleConfirm}
              className="w-full rounded-2xl bg-[#FC8019] py-3.5 text-sm font-bold text-white shadow-md hover:bg-[#E36B09] disabled:bg-slate-300 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              Confirm Break Order • ₹{totals.totalAmount}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
