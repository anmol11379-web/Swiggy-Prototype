import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, Minus, Plus, Sparkles, Star } from 'lucide-react';
import { useLectureGap } from '../../store/LectureGapContext';
import { getRemainingCapacity, getSlotStatus } from '../../services/engine';
import { SlotStatusBadge, VegIndicator } from '../../components/StatusBadge';

export const RestaurantMenuPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const {
    restaurants,
    menuItems,
    slots,
    cart,
    addToCart,
    updateCartQuantity,
    demoBreakMinutes,
    selectedSlotId,
    setSelectedSlotId,
    campuses,
    selectedCampusId,
  } = useLectureGap();

  const restaurant = restaurants.find((r) => r.id === id);
  const campus = campuses.find((c) => c.id === selectedCampusId) ?? campuses[0];

  if (!restaurant) {
    return (
      <div className="rounded-2xl bg-white p-12 text-center border border-orange-100">
        <p className="font-display text-lg font-bold">Restaurant not found</p>
        <Link to="/student/restaurants" className="text-sm text-[#FC8019] font-semibold mt-2 inline-block">
          ← Back to restaurants
        </Link>
      </div>
    );
  }

  const items = menuItems.filter((m) => m.restaurantId === restaurant.id);
  const restSlots = slots.filter((s) => s.restaurantId === restaurant.id);

  return (
    <div className="space-y-6">
      <Link
        to="/student/restaurants"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#555555] hover:text-[#FC8019]"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Campus Outlets
      </Link>

      {/* Restaurant Header */}
      <div className="overflow-hidden rounded-3xl bg-white border border-orange-100 shadow-xs">
        <div className="grid md:grid-cols-12">
          <div className="md:col-span-4 h-48 md:h-auto bg-orange-50">
            <img
              src={restaurant.image}
              alt={restaurant.name}
              className="h-full w-full object-cover"
            />
          </div>
          <div className="md:col-span-8 p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#202124]">
                  {restaurant.name}
                </h1>
                <p className="text-sm text-[#777777] mt-1">{restaurant.description}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-[#198754] flex items-center gap-1">
                  <Star className="h-3.5 w-3.5 fill-[#198754]" />
                  {restaurant.rating} ({restaurant.reviewCount})
                </span>
                <span className="rounded-xl bg-orange-50 px-3 py-1.5 text-xs font-bold text-[#E36B09] flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" /> ~{restaurant.avgPrepTime} min prep
                </span>
              </div>
            </div>

            {/* Quick Pickup Slot Picker */}
            <div className="pt-3 border-t border-slate-100">
              <p className="text-xs font-bold uppercase tracking-wider text-[#777777] mb-2">
                Select Pickup Break Slot
              </p>
              <div className="flex flex-wrap gap-2">
                {restSlots.map((slot) => {
                  const status = getSlotStatus(slot);
                  const rem = getRemainingCapacity(slot);
                  const disabled = status !== 'OPEN';
                  const selected = selectedSlotId === slot.id;
                  const pp = campus.pickupPoints.find((p) => p.id === slot.pickupPointId);
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => setSelectedSlotId(slot.id)}
                      className={`rounded-xl border px-3 py-2 text-left transition-all ${
                        disabled
                          ? 'bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed'
                          : selected
                          ? 'bg-[#FFF3E8] border-[#FC8019] ring-1 ring-[#FC8019] cursor-pointer'
                          : 'bg-white border-orange-100 hover:border-[#FC8019] cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-[#202124]">{slot.label}</span>
                        <SlotStatusBadge status={status} remaining={rem} />
                      </div>
                      <p className="text-[11px] text-[#777777] mt-0.5">
                        Pickup: {pp?.shortName ?? 'Campus Gate'}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Menu Items */}
      <div className="space-y-4">
        <h2 className="font-display text-xl font-bold text-[#202124]">
          Menu ({items.length} items)
        </h2>

        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => {
            const cartEntry = cart.find((c) => c.menuItem.id === item.id);
            const fitsBreak = item.preparationTime <= demoBreakMinutes;

            return (
              <div
                key={item.id}
                className="flex gap-4 rounded-2xl bg-white p-4 border border-orange-100 shadow-xs"
              >
                <img
                  src={item.image}
                  alt={item.name}
                  className="h-24 w-24 rounded-xl object-cover shrink-0 bg-orange-50"
                />
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <VegIndicator isVeg={item.isVeg} />
                        <span className="text-[11px] font-semibold text-[#777777]">
                          {item.category}
                        </span>
                      </div>
                      {fitsBreak ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-[#198754]">
                          <Sparkles className="h-3 w-3" /> Fits {demoBreakMinutes}m break
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-[#B77900]">
                          {item.preparationTime}m prep
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-base font-bold text-[#202124] mt-1">
                      {item.name}
                    </h3>
                    <p className="text-xs text-[#777777] line-clamp-2 mt-0.5">
                      {item.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between mt-3">
                    <div>
                      <span className="text-sm font-extrabold text-[#202124]">₹{item.price}</span>
                      <span className="text-[11px] text-[#777777] ml-2">
                        • {item.preparationTime} min prep
                      </span>
                    </div>

                    {!item.available ? (
                      <span className="text-xs font-semibold text-red-500">Unavailable</span>
                    ) : cartEntry ? (
                      <div className="flex items-center gap-2 rounded-xl border border-[#FC8019] bg-[#FFF3E8] px-2 py-1">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.id, -1)}
                          className="p-1 text-[#FC8019] hover:bg-orange-100 rounded-lg cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="text-xs font-extrabold text-[#202124] min-w-[16px] text-center">
                          {cartEntry.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.id, 1)}
                          className="p-1 text-[#FC8019] hover:bg-orange-100 rounded-lg cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => addToCart(item)}
                        className="rounded-xl bg-[#FC8019] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#E36B09] transition-colors cursor-pointer"
                      >
                        + Add
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
