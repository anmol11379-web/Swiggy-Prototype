import React, { useState } from 'react';
import { CalendarClock, Clock, MapPin, Plus, Trash2, CheckCircle2, Building2 } from 'lucide-react';
import { useLectureGap } from '../../store/LectureGapContext';
import { getPickupPointsForHostel, getRemainingCapacity, getSlotStatus } from '../../services/engine';
import { SlotStatusBadge } from '../../components/StatusBadge';
import { HostelSelector } from '../../components/HostelSelector';
import { VTOP_BASE_TEMPLATE, VTOP_DAYS, VTOP_PERIODS } from '../../data/seed';
import type { VtopDay } from '../../types';

export const TimetablePage: React.FC = () => {
  const {
    campuses,
    selectedCampusId,
    setSelectedCampusId,
    preferredPickupPointId,
    setPreferredPickupPointId,
    studentHostel,
    setStudentHostel,
    timetable,
    vtopGrid,
    addTimetableEntry,
    removeTimetableEntry,
    setVtopCellCourse,
    loadVtopPreset,
    slots,
    restaurants,
  } = useLectureGap();

  const [selectedDay, setSelectedDay] = useState<VtopDay>('MON');
  const [editingCell, setEditingCell] = useState<{ day: VtopDay; periodId: string; slotCode: string } | null>(null);
  const [courseDraft, setCourseDraft] = useState('');
  const activeGrid = vtopGrid ?? VTOP_BASE_TEMPLATE;

  const campus = campuses.find((c) => c.id === selectedCampusId) ?? campuses[0];

  const [title, setTitle] = useState('');
  const [type, setType] = useState<'lecture' | 'break'>('break');
  const [startTime, setStartTime] = useState('15:00');
  const [endTime, setEndTime] = useState('15:15');
  const [room, setRoom] = useState('');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addTimetableEntry({
      title: title.trim(),
      type,
      startTime,
      endTime,
      room: type === 'lecture' ? room.trim() || undefined : undefined,
    });
    setTitle('');
    setRoom('');
  };

  const breaks = timetable.filter((t) => t.type === 'break');

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#202124]">
          Timetable &amp; Hostel Profile
        </h1>
        <p className="text-sm text-[#777777]">
          Configure your weekly FFCS slot grid (08:30–19:30). Click any cell to toggle a free LectureGap slot.
        </p>
      </div>

      {/* VIT Bhopal VTOP Weekly Timetable Grid */}
      <div className="rounded-3xl bg-white p-5 border border-orange-100 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-[#202124] flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-[#FC8019]" />
              Weekly Timetable (FFCS Format)
            </h2>
            <p className="text-xs text-[#777777]">
              Click any slot (e.g. A11, B11, C11) to assign your course or keep it as a Free LectureGap
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => loadVtopPreset('blank')}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#555555] hover:border-[#FC8019] cursor-pointer"
            >
              Blank Format
            </button>
            <button
              type="button"
              onClick={() => loadVtopPreset('sample')}
              className="rounded-lg border border-orange-200 bg-orange-50 px-2.5 py-1 text-xs font-semibold text-[#E36B09] hover:bg-orange-100 cursor-pointer"
            >
              Load Sample
            </button>
            <div className="flex items-center gap-1">
              {VTOP_DAYS.map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer transition-colors ${
                    selectedDay === day
                      ? 'bg-[#FC8019] text-white'
                      : 'bg-[#FFF9F4] text-[#555555] hover:bg-orange-100'
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Mobile Card View for Selected Day */}
        <div className="sm:hidden grid grid-cols-2 gap-2">
          {VTOP_PERIODS.map((p) => {
            const cell = activeGrid[selectedDay]?.[p.id];
            if (!cell || cell.isLunch) {
              return (
                <div
                  key={p.id}
                  className="col-span-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-center text-xs font-semibold text-[#777777]"
                >
                  Lunch Break (13:10 – 13:15)
                </div>
              );
            }
            const hasClass = Boolean(cell.course);
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  if (hasClass) {
                    setVtopCellCourse(selectedDay, p.id, undefined);
                    setEditingCell(null);
                    setCourseDraft('');
                  } else {
                    const defaultLabel = `${cell.slotCode}-Class`;
                    setVtopCellCourse(selectedDay, p.id, defaultLabel);
                    setEditingCell({ day: selectedDay, periodId: p.id, slotCode: cell.slotCode });
                    setCourseDraft(defaultLabel);
                  }
                }}
                className={`border p-2.5 text-left transition-all cursor-pointer ${
                  hasClass
                    ? 'bg-[#FF6B7D] border-[#F25569] text-white'
                    : 'bg-white border-slate-200 text-[#202124]'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span>{cell.slotCode}</span>
                  <span className="opacity-85">{p.startTime}–{p.endTime}</span>
                </div>
                <p className={`text-xs mt-1 truncate font-semibold ${hasClass ? 'text-white' : 'text-[#198754]'}`}>
                  {hasClass ? cell.course : 'Free Gap'}
                </p>
              </button>
            );
          })}
        </div>

        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-center text-[11px]">
            <thead>
              <tr className="bg-slate-100 text-[#202124]">
                <th rowSpan={2} className="border border-slate-300 px-2 py-2 font-bold w-16">
                  THEORY
                </th>
                <th className="border border-slate-300 px-2 py-1 font-semibold text-[#555555]">
                  Start
                </th>
                {VTOP_PERIODS.map((p) => (
                  <th key={`${p.id}-s`} className="border border-slate-300 px-2 py-1 font-bold">
                    {p.isLunch ? 'Lunch' : p.startTime}
                  </th>
                ))}
              </tr>
              <tr className="bg-slate-100 text-[#202124]">
                <th className="border border-slate-300 px-2 py-1 font-semibold text-[#555555]">
                  End
                </th>
                {VTOP_PERIODS.map((p) => (
                  <th key={`${p.id}-e`} className="border border-slate-300 px-2 py-1 font-bold">
                    {p.isLunch ? 'Lunch' : p.endTime}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {VTOP_DAYS.map((day) => {
                const isSelected = day === selectedDay;
                return (
                  <tr
                    key={day}
                    className={isSelected ? 'ring-2 ring-[#FC8019]/50' : ''}
                  >
                    <td className="border border-slate-300 bg-slate-100 px-2 py-2.5 font-extrabold text-[#202124]">
                      {day}
                    </td>
                    <td className="border border-slate-300 bg-slate-50 px-2 py-2.5 font-semibold text-[#555555]">
                      THEORY
                    </td>
                    {VTOP_PERIODS.map((p) => {
                      const cell = activeGrid[day]?.[p.id];
                      if (!cell || cell.isLunch) {
                        return (
                          <td
                            key={p.id}
                            className="border border-slate-300 bg-amber-50/60 px-2 py-2.5 font-semibold text-[#777777]"
                          >
                            Lunch
                          </td>
                        );
                      }
                      const hasClass = Boolean(cell.course);
                      const isEditingThis =
                        editingCell?.day === day && editingCell?.periodId === p.id;
                      return (
                        <td
                          key={p.id}
                          onClick={() => {
                            if (hasClass) {
                              setVtopCellCourse(day, p.id, undefined);
                              setEditingCell(null);
                              setCourseDraft('');
                            } else {
                              const defaultLabel = `${cell.slotCode}-Class`;
                              setVtopCellCourse(day, p.id, defaultLabel);
                              setEditingCell({ day, periodId: p.id, slotCode: cell.slotCode });
                              setCourseDraft(defaultLabel);
                            }
                          }}
                          title={
                            hasClass
                              ? `${cell.course} (Click to mark as Free Gap)`
                              : `Slot ${cell.slotCode} (${p.startTime}–${p.endTime}) — Click to mark as Class`
                          }
                          className={`border border-slate-300 px-1.5 py-2 cursor-pointer transition-all select-none ${
                            hasClass
                              ? 'bg-[#FF6B7D] text-white font-semibold hover:bg-[#F25569]'
                              : 'bg-white text-[#555555] hover:bg-orange-50'
                          } ${isEditingThis ? 'ring-2 ring-inset ring-[#202124]' : ''}`}
                        >
                          {hasClass ? (
                            <span className="block leading-tight break-words">{cell.course}</span>
                          ) : (
                            <div className="space-y-0.5">
                              <span className="font-bold text-[#202124]">{cell.slotCode}</span>
                              <span className="block text-[9px] font-semibold text-[#198754]">
                                Free Gap
                              </span>
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Inline Slot Editor */}
        {editingCell && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setVtopCellCourse(editingCell.day, editingCell.periodId, courseDraft);
              setEditingCell(null);
            }}
            className="animate-modal-in rounded-2xl bg-orange-50/80 border border-orange-200 p-3.5 flex flex-wrap items-center gap-2.5"
          >
            <span className="text-xs font-bold text-[#202124]">
              Edit {editingCell.day} • Slot {editingCell.slotCode}:
            </span>
            <input
              type="text"
              value={courseDraft}
              onChange={(e) => setCourseDraft(e.target.value)}
              placeholder={`e.g. ${editingCell.slotCode}-CSE2001-LTP-AB02-204`}
              className="flex-1 min-w-[220px] rounded-xl border border-orange-200 bg-white px-3 py-1.5 text-xs focus:border-[#FC8019] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-[#FC8019] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#E36B09] cursor-pointer"
            >
              Save Class
            </button>
            <button
              type="button"
              onClick={() => {
                setVtopCellCourse(editingCell.day, editingCell.periodId, undefined);
                setEditingCell(null);
              }}
              className="rounded-xl bg-white border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#198754] hover:bg-emerald-50 cursor-pointer"
            >
              Mark Free Gap
            </button>
            <button
              type="button"
              onClick={() => setEditingCell(null)}
              className="text-xs font-semibold text-[#777777] px-2 cursor-pointer"
            >
              Cancel
            </button>
          </form>
        )}

        {/* Detected Free Gaps for Selected Day */}
        <div className="rounded-2xl bg-[#FFF9F4] p-3.5 border border-orange-100 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[#202124] mr-1">
            {selectedDay} LectureGaps:
          </span>
          {VTOP_PERIODS.filter((p) => !p.isLunch && !activeGrid[selectedDay]?.[p.id]?.course).map(
            (p) => (
              <span
                key={p.id}
                className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-bold text-[#198754]"
              >
                {activeGrid[selectedDay][p.id].slotCode} ({p.startTime}–{p.endTime})
              </span>
            )
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Hostel Profile, Campus & Pickup Point */}
        <div className="lg:col-span-5 space-y-6">
          <div className="rounded-2xl bg-white p-5 border border-orange-100 shadow-xs space-y-4">
            <h2 className="font-display text-base font-bold flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[#FC8019]" />
              Your VIT Bhopal Hostel Profile
            </h2>
            <HostelSelector
              selectedHostel={studentHostel}
              onSelect={setStudentHostel}
              compact
            />
          </div>

          <div className="rounded-2xl bg-white p-5 border border-orange-100 shadow-xs space-y-4">
            <h2 className="font-display text-base font-bold flex items-center gap-2">
              <MapPin className="h-4 w-4 text-[#FC8019]" />
              Campus & Hostel Pickup Point
            </h2>
            <div>
              <label className="block text-xs font-semibold text-[#555555] mb-1.5">
                University
              </label>
              <select
                value={selectedCampusId}
                onChange={(e) => setSelectedCampusId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-[#FFF9F4] px-3.5 py-2.5 text-sm font-medium focus:border-[#FC8019] focus:outline-none"
              >
                {campuses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.city})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#555555]">
                Pickup Points for {studentHostel ?? 'Your Hostel'}
              </label>
              {getPickupPointsForHostel(campus, studentHostel ?? undefined).map((pp) => {
                const selected = pp.id === preferredPickupPointId;
                return (
                  <button
                    key={pp.id}
                    type="button"
                    onClick={() => setPreferredPickupPointId(pp.id)}
                    className={`w-full text-left rounded-xl p-3 border transition-all cursor-pointer ${
                      selected
                        ? 'border-[#FC8019] bg-[#FFF3E8]'
                        : 'border-slate-200 bg-white hover:border-orange-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-[#202124]">{pp.name}</span>
                      {selected && <CheckCircle2 className="h-4 w-4 text-[#FC8019]" />}
                    </div>
                    <p className="text-xs text-[#777777] mt-0.5">
                      {pp.zone} • {pp.walkingMinutes} min walk
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Add Lecture or Free Period */}
          <form
            onSubmit={handleAdd}
            className="rounded-2xl bg-white p-5 border border-orange-100 shadow-xs space-y-4"
          >
            <h2 className="font-display text-base font-bold flex items-center gap-2">
              <Plus className="h-4 w-4 text-[#FC8019]" />
              Add Lecture or Free Period
            </h2>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setType('break')}
                className={`rounded-xl py-2 text-xs font-bold border cursor-pointer ${
                  type === 'break'
                    ? 'bg-[#FC8019] text-white border-[#FC8019]'
                    : 'bg-white text-[#555555] border-slate-200'
                }`}
              >
                Free Period / Break
              </button>
              <button
                type="button"
                onClick={() => setType('lecture')}
                className={`rounded-xl py-2 text-xs font-bold border cursor-pointer ${
                  type === 'lecture'
                    ? 'bg-[#202124] text-white border-[#202124]'
                    : 'bg-white text-[#555555] border-slate-200'
                }`}
              >
                Lecture
              </button>
            </div>
            <input
              type="text"
              placeholder={type === 'break' ? 'e.g. Post-Lab Coffee Break' : 'e.g. ME 202 Thermodynamics'}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-[#FC8019] focus:outline-none"
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[11px] font-semibold text-[#777777]">Start</label>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-[11px] font-semibold text-[#777777]">End</label>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
            {type === 'lecture' && (
              <input
                type="text"
                placeholder="Room (e.g. LH-201)"
                value={room}
                onChange={(e) => setRoom(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
              />
            )}
            <button
              type="submit"
              className="w-full rounded-xl bg-[#FC8019] py-2.5 text-sm font-bold text-white hover:bg-[#E36B09] transition-colors cursor-pointer"
            >
              Save to Timetable
            </button>
          </form>
        </div>

        {/* Right: Timetable & Generated Pickup Slots */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl bg-white p-5 border border-orange-100 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-[#FC8019]" />
                Your Daily Schedule ({breaks.length} breaks detected)
              </h2>
              <span className="text-xs text-[#777777]">Preconfigured Timetable</span>
            </div>

            <div className="space-y-2">
              {timetable.map((entry) => (
                <div
                  key={entry.id}
                  className={`flex items-center justify-between rounded-xl px-4 py-3 border ${
                    entry.type === 'break'
                      ? 'bg-[#FFF3E8] border-orange-200'
                      : 'bg-slate-50 border-slate-200/70'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono font-bold text-[#202124] min-w-[95px]">
                      {entry.startTime} – {entry.endTime}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-[#202124]">{entry.title}</p>
                      <p className="text-[11px] text-[#777777]">
                        {entry.type === 'break'
                          ? 'Eligible for LectureGap Scheduled Pickup'
                          : `Lecture ${entry.room ? `• ${entry.room}` : ''}`}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeTimetableEntry(entry.id)}
                    className="text-slate-400 hover:text-red-500 p-1 cursor-pointer"
                    title="Remove entry"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-white p-5 border border-orange-100 shadow-xs space-y-3">
            <h2 className="font-display text-base font-bold flex items-center gap-2">
              <Clock className="h-4 w-4 text-[#FC8019]" />
              Available Pickup Slots Matching Your Breaks
            </h2>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {slots
                .filter((s) => s.campusId === selectedCampusId)
                .slice(0, 6)
                .map((slot) => {
                  const rest = restaurants.find((r) => r.id === slot.restaurantId);
                  return (
                    <div
                      key={slot.id}
                      className="rounded-xl border border-orange-100 bg-[#FFF9F4] p-3 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-xs font-bold text-[#202124]">{slot.label}</p>
                        <p className="text-[11px] text-[#777777]">{rest?.name}</p>
                      </div>
                      <SlotStatusBadge
                        status={getSlotStatus(slot)}
                        remaining={getRemainingCapacity(slot)}
                      />
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
