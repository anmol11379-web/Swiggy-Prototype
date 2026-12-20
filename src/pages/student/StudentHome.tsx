import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Flame,
  MapPin,
  Sparkles,
  Star,
  Tag,
  Timer,
  Utensils,
  Zap,
} from 'lucide-react';
import { useLectureGap } from '../../store/LectureGapContext';
import {
  computeSmartBreakMatches,
  getRemainingCapacity,
  getSlotStatus,
} from '../../services/engine';
import { OrderStatusBadge, SlotStatusBadge, VegIndicator } from '../../components/StatusBadge';

export const StudentHome: React.FC = () => {
  const {
    currentUser,
    campuses,
    selectedCampusId,
    preferredPickupPointId,
    studentHostel,
    demoBreakMinutes,
    setDemoBreakMinutes,
    restaurants,
    menuItems,
    slots,
    orders,
    timetable,
    addToCart,
  } = useLectureGap();

  const campus = campuses.find((c) => c.id === selectedCampusId) ?? campuses[0];
  const preferredPP =
    campus.pickupPoints.find((p) => p.id === preferredPickupPointId) ?? campus.pickupPoints[0];

  // Live-looking countdown to next break (ticks every second)
  const [secondsLeft, setSecondsLeft] = useState(14 * 60 + 32);
  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 15 * 60));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  const nextBreak = timetable.find((t) => t.type === 'break');
  const campusRestaurants = restaurants.filter((r) => r.campusId === campus.id);
  const smartMatches = computeSmartBreakMatches(
    menuItems,
    campusRestaurants,
    slots,
    demoBreakMinutes,
    preferredPickupPointId
  ).slice(0, 3);

  const studentOrders = orders.filter((o) => o.studentId === currentUser.id).slice(0, 3);

  const campusSlots = slots
    .filter((s) => s.campusId === campus.id)
    .slice(0, 4);

  return (
    <div className="space-y-8">
      {/* Welcome & Campus Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#FC8019]">
            Welcome back, {currentUser.name.split(' ')[0]}
          </p>
          <div className="flex flex-wrap items-center gap-2 mt-0.5 text-sm text-[#555555]">
            <MapPin className="h-4 w-4 text-[#FC8019]" />
            <span className="font-semibold text-[#202124]">{campus.name}</span>
            <span>•</span>
            <span className="inline-flex items-center rounded-lg bg-orange-100 px-2 py-0.5 text-xs font-bold text-[#E36B09]">
              Hostel: {studentHostel ?? 'Select Hostel'}
            </span>
            <span>•</span>
            <span>Pickup: {preferredPP.shortName}</span>
            <Link
              to="/student/timetable"
              className="text-xs font-semibold text-[#FC8019] hover:underline ml-1"
            >
              Change Hostel / Pickup
            </Link>
          </div>
        </div>

        {/* Break Duration Simulator for Smart Match */}
        <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 border border-orange-100 shadow-xs">
          <Timer className="h-4 w-4 text-[#FC8019]" />
          <span className="text-xs font-medium text-[#555555]">Next Break Length:</span>
          {[10, 15, 30].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setDemoBreakMinutes(m)}
              className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                demoBreakMinutes === m
                  ? 'bg-[#FC8019] text-white'
                  : 'bg-[#FFF9F4] text-[#555555] hover:bg-orange-100'
              }`}
            >
              {m}m
            </button>
          ))}
        </div>
      </div>

      {/* Hero Section */}
      <section className="relative overflow-hidden rounded-3xl bg-[#202124] p-6 sm:p-10 text-white shadow-lg">
        <div className="grid gap-8 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-orange-300 border border-white/10">
              <Zap className="h-3.5 w-3.5 text-[#FC8019]" />
              Zero-Wait Campus Pickup • {campus.shortName}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold leading-tight tracking-tight">
              Your next lecture can wait.{' '}
              <span className="text-[#FC8019]">Your food won&apos;t.</span>
            </h1>
            <p className="max-w-xl text-sm sm:text-base text-slate-300 leading-relaxed">
              Pre-order from campus kitchens before the bell rings. LectureGap batches your meal
              with your exact break slot so it&apos;s hot and waiting at {preferredPP.shortName}.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/student/restaurants"
                className="inline-flex items-center gap-2 rounded-2xl bg-[#FC8019] px-6 py-3.5 text-sm font-bold text-white shadow-md hover:bg-[#E36B09] transition-all"
              >
                Order for My Break
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/student/group"
                className="inline-flex items-center gap-2 rounded-2xl bg-white/10 px-5 py-3.5 text-sm font-semibold text-white hover:bg-white/20 transition-all"
              >
                Start Break Together
              </Link>
            </div>
          </div>

          {/* Live Next-Break Countdown Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-orange-300">
                  Next Scheduled Break
                </span>
                <Link
                  to="/student/timetable"
                  className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/30"
                >
                  Timetable →
                </Link>
              </div>
              <div className="flex items-baseline justify-between">
                <div>
                  <p className="text-2xl font-extrabold font-display">
                    {nextBreak ? `${nextBreak.startTime} – ${nextBreak.endTime}` : '11:00 – 11:15'}
                  </p>
                  <p className="text-xs text-slate-300 mt-0.5">
                    {nextBreak?.title ?? 'Short Mid-Morning Break'} ({demoBreakMinutes} mins)
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-mono font-extrabold text-[#FC8019]">
                    {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
                  </p>
                  <p className="text-[11px] text-slate-400">until break starts</p>
                </div>
              </div>
              <div className="rounded-xl bg-black/30 p-3 flex items-center justify-between text-xs">
                <span className="text-slate-300">Preferred Pickup Point</span>
                <span className="font-semibold text-white">{preferredPP.shortName} ({preferredPP.walkingMinutes} min walk)</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Signature Differentiator: Best Fit for Your Break */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-100 text-[#FC8019]">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold text-[#202124]">
                Best Fit for Your Break
              </h2>
              <p className="text-xs text-[#777777]">
                LectureGap Smart Match — ranked by your {demoBreakMinutes}-minute break, prep time & live slot capacity
              </p>
            </div>
          </div>
          <Link
            to="/student/restaurants"
            className="text-xs font-bold text-[#FC8019] hover:underline"
          >
            Explore all →
          </Link>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {smartMatches.map((match) => (
            <div
              key={match.item.id}
              className="flex flex-col justify-between rounded-2xl bg-white p-4 border border-orange-100 shadow-xs hover:shadow-md transition-all"
            >
              <div>
                <div className="flex items-start gap-3">
                  <img
                    src={match.item.image}
                    alt={match.item.name}
                    className="h-20 w-20 rounded-xl object-cover shrink-0 bg-orange-50"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <VegIndicator isVeg={match.item.isVeg} />
                      <span className="text-[11px] font-semibold text-[#777777] truncate">
                        {match.restaurant.name}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-bold text-[#202124] mt-0.5 truncate">
                      {match.item.name}
                    </h3>
                    <div className="flex items-center gap-2 mt-1 text-xs">
                      <span className="font-bold text-[#202124]">₹{match.item.price}</span>
                      <span className="text-[#777777]">•</span>
                      <span className="inline-flex items-center gap-1 font-medium text-[#198754]">
                        <Clock className="h-3 w-3" /> {match.item.preparationTime} min prep
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-3 rounded-xl bg-[#FFF9F4] p-2.5 border border-orange-100">
                  <p className="text-xs font-medium text-[#202124] leading-snug">
                    {match.reason}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between pt-2 border-t border-slate-100">
                <span className="text-[11px] font-semibold text-[#777777]">
                  Slot: {match.slot.startTime}–{match.slot.endTime}
                </span>
                <button
                  type="button"
                  onClick={() => addToCart(match.item)}
                  className="rounded-xl bg-[#FC8019] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#E36B09] transition-colors cursor-pointer"
                >
                  + Add
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Made for Your Campus */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-[#202124]">
              Made for Your Campus
            </h2>
            <p className="text-xs text-[#777777]">
              Participating {campus.shortName} food outlets with live scheduled pickup slots
            </p>
          </div>
          <Link
            to="/student/restaurants"
            className="text-xs font-bold text-[#FC8019] hover:underline"
          >
            View all outlets →
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {campusRestaurants.map((rest) => {
            const restSlots = slots.filter(
              (s) => s.restaurantId === rest.id && getSlotStatus(s) === 'OPEN'
            );
            const nextOpen = restSlots[0];
            return (
              <Link
                key={rest.id}
                to={`/student/restaurants/${rest.id}`}
                className="group overflow-hidden rounded-2xl bg-white border border-orange-100 shadow-xs hover:shadow-md transition-all"
              >
                <div className="relative h-40 overflow-hidden bg-orange-50">
                  <img
                    src={rest.image}
                    alt={rest.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-1.5">
                    <span className="rounded-lg bg-white/95 px-2 py-1 text-xs font-bold text-[#202124] shadow-xs flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 fill-[#FC8019] text-[#FC8019]" />
                      {rest.rating}
                    </span>
                    <span className="rounded-lg bg-[#202124]/85 px-2 py-1 text-xs font-semibold text-white">
                      ~{rest.avgPrepTime} min prep
                    </span>
                  </div>
                </div>
                <div className="p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-[#202124]">
                      {rest.name}
                    </h3>
                    {!rest.active && (
                      <span className="text-[11px] font-semibold text-red-600">Offline</span>
                    )}
                  </div>
                  <p className="text-xs text-[#777777] line-clamp-1">{rest.tagline}</p>
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                    {nextOpen ? (
                      <>
                        <span className="font-medium text-[#555555]">
                          Next: {nextOpen.startTime}–{nextOpen.endTime}
                        </span>
                        <SlotStatusBadge
                          status={getSlotStatus(nextOpen)}
                          remaining={getRemainingCapacity(nextOpen)}
                        />
                      </>
                    ) : (
                      <span className="text-red-600 font-semibold">No open slots</span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Bottom Grid: Available Slots, Today's Offers, Recent Orders */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Available Pickup Slots */}
        <div className="rounded-2xl bg-white p-5 border border-orange-100 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#FC8019]" />
              Live Break Slots
            </h3>
            <Link to="/student/timetable" className="text-xs font-semibold text-[#FC8019]">
              Timetable
            </Link>
          </div>
          <div className="space-y-2.5">
            {campusSlots.map((slot) => {
              const rest = restaurants.find((r) => r.id === slot.restaurantId);
              const rem = getRemainingCapacity(slot);
              return (
                <div
                  key={slot.id}
                  className="flex items-center justify-between rounded-xl bg-[#FFF9F4] px-3 py-2.5 border border-orange-100/70"
                >
                  <div>
                    <p className="text-xs font-bold text-[#202124]">{slot.label}</p>
                    <p className="text-[11px] text-[#777777]">{rest?.name}</p>
                  </div>
                  <SlotStatusBadge status={getSlotStatus(slot)} remaining={rem} />
                </div>
              );
            })}
          </div>
        </div>

        {/* Today's Offers */}
        <div className="rounded-2xl bg-white p-5 border border-orange-100 shadow-xs space-y-4">
          <h3 className="font-display text-base font-bold flex items-center gap-2">
            <Tag className="h-4 w-4 text-[#FC8019]" />
            Today&apos;s Campus Offers
          </h3>
          <div className="space-y-3">
            <div className="rounded-xl bg-gradient-to-r from-orange-50 to-amber-50 p-3.5 border border-orange-200/70">
              <div className="flex items-center gap-2 text-xs font-bold text-[#E36B09]">
                <Flame className="h-4 w-4" /> AUTO-APPLIED AT CHECKOUT
              </div>
              <p className="text-sm font-bold text-[#202124] mt-1">Flat ₹15 OFF on ₹120+</p>
              <p className="text-xs text-[#777777] mt-0.5">
                Valid on all scheduled break orders & Break Together squads.
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50/70 p-3.5 border border-emerald-200/70">
              <p className="text-sm font-bold text-[#198754]">₹10 OFF on ₹80+ Quick Combos</p>
              <p className="text-xs text-[#555555] mt-0.5">
                Beat the 11 AM rush by pre-booking before your lecture starts.
              </p>
            </div>
          </div>
        </div>

        {/* Recent Orders */}
        <div className="rounded-2xl bg-white p-5 border border-orange-100 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold flex items-center gap-2">
              <Utensils className="h-4 w-4 text-[#FC8019]" />
              Recent Orders
            </h3>
            <Link to="/student/orders" className="text-xs font-semibold text-[#FC8019]">
              View all
            </Link>
          </div>
          {studentOrders.length === 0 ? (
            <p className="text-xs text-[#777777] py-6 text-center">
              No orders yet. Pick a break slot to get started!
            </p>
          ) : (
            <div className="space-y-2.5">
              {studentOrders.map((order) => (
                <Link
                  key={order.id}
                  to={`/student/orders/${order.id}`}
                  className="flex items-center justify-between rounded-xl bg-[#FFF9F4] px-3.5 py-2.5 border border-orange-100 hover:border-[#FC8019] transition-colors"
                >
                  <div>
                    <p className="text-xs font-bold text-[#202124]">
                      {order.id} • {order.restaurantName}
                    </p>
                    <p className="text-[11px] text-[#777777]">
                      {order.slotLabel} • ₹{order.totalAmount}
                    </p>
                  </div>
                  <OrderStatusBadge status={order.status} />
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
