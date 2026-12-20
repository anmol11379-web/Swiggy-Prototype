import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, Search, Star, Leaf, SlidersHorizontal } from 'lucide-react';
import { useLectureGap } from '../../store/LectureGapContext';
import { getRemainingCapacity, getSlotStatus } from '../../services/engine';
import { SlotStatusBadge } from '../../components/StatusBadge';

export const RestaurantsPage: React.FC = () => {
  const { restaurants, slots, selectedCampusId, menuItems } = useLectureGap();
  const [search, setSearch] = useState('');
  const [vegOnly, setVegOnly] = useState(false);
  const [maxPrep, setMaxPrep] = useState<number>(30);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const categories = ['All', 'Snacks', 'Sandwiches', 'Rolls & Wraps', 'South Indian', 'Meals & Thalis', 'Beverages'];

  const filtered = restaurants.filter((r) => {
    if (r.campusId !== selectedCampusId) return false;
    if (vegOnly && !r.isPureVeg) return false;
    if (r.avgPrepTime > maxPrep) return false;
    if (selectedCategory !== 'All' && !r.cuisines.includes(selectedCategory)) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchRest =
        r.name.toLowerCase().includes(q) || r.tagline.toLowerCase().includes(q);
      const matchMenu = menuItems.some(
        (m) => m.restaurantId === r.id && m.name.toLowerCase().includes(q)
      );
      if (!matchRest && !matchMenu) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#202124]">
            Campus Restaurants
          </h1>
          <p className="text-sm text-[#777777]">
            Discover kitchens ready for your next lecture break
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#777777]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search dosa, sandwich, cold coffee..."
            className="w-full rounded-2xl border border-orange-200 bg-white pl-10 pr-4 py-2.5 text-sm focus:border-[#FC8019] focus:outline-none"
          />
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#202124] text-white'
                  : 'bg-white text-[#555555] border border-orange-100 hover:border-[#FC8019]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setVegOnly(!vegOnly)}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold border cursor-pointer ${
              vegOnly
                ? 'bg-emerald-50 border-[#198754] text-[#198754]'
                : 'bg-white border-slate-200 text-[#555555]'
            }`}
          >
            <Leaf className="h-3.5 w-3.5" /> Pure Veg
          </button>

          <div className="flex items-center gap-1.5 rounded-xl bg-white border border-slate-200 px-3 py-1.5 text-xs">
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#777777]" />
            <select
              value={maxPrep}
              onChange={(e) => setMaxPrep(Number(e.target.value))}
              className="bg-transparent font-semibold text-[#202124] focus:outline-none"
            >
              <option value={30}>Any Prep Time</option>
              <option value={6}>Under 6 mins</option>
              <option value={10}>Under 10 mins</option>
            </select>
          </div>
        </div>
      </div>

      {/* Restaurant Cards */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white p-12 text-center border border-orange-100">
          <p className="font-display text-lg font-bold text-[#202124]">No matching outlets</p>
          <p className="text-sm text-[#777777] mt-1">
            Try clearing your search or prep-time filter.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((rest) => {
            const openSlots = slots.filter(
              (s) => s.restaurantId === rest.id && getSlotStatus(s) === 'OPEN'
            );
            const nextSlot = openSlots[0];
            return (
              <Link
                key={rest.id}
                to={`/student/restaurants/${rest.id}`}
                className="group flex flex-col overflow-hidden rounded-2xl bg-white border border-orange-100 shadow-xs hover:shadow-md transition-all"
              >
                <div className="relative h-44 bg-orange-50 overflow-hidden">
                  <img
                    src={rest.image}
                    alt={rest.name}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute bottom-3 left-3 flex items-center gap-2">
                    <span className="rounded-lg bg-white/95 px-2.5 py-1 text-xs font-bold text-[#202124] flex items-center gap-1 shadow-xs">
                      <Star className="h-3.5 w-3.5 fill-[#FC8019] text-[#FC8019]" />
                      {rest.rating} ({rest.reviewCount})
                    </span>
                    <span className="rounded-lg bg-[#202124]/85 px-2.5 py-1 text-xs font-semibold text-white flex items-center gap-1">
                      <Clock className="h-3 w-3" /> {rest.avgPrepTime} min
                    </span>
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-lg font-bold text-[#202124]">
                        {rest.name}
                      </h2>
                      {rest.isPureVeg && (
                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-[#198754]">
                          PURE VEG
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#777777] mt-1">{rest.description}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    {nextSlot ? (
                      <>
                        <span className="text-xs font-semibold text-[#555555]">
                          Next: {nextSlot.startTime}–{nextSlot.endTime}
                        </span>
                        <SlotStatusBadge
                          status={getSlotStatus(nextSlot)}
                          remaining={getRemainingCapacity(nextSlot)}
                        />
                      </>
                    ) : (
                      <span className="text-xs font-semibold text-red-600">
                        All slots full or paused
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};
