import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Copy, Plus, Users, CheckCircle2, ShoppingBag } from 'lucide-react';
import { useLectureGap } from '../../store/LectureGapContext';
import { calculateOrderTotals, getRemainingCapacity, getSlotStatus } from '../../services/engine';
import { SlotStatusBadge, VegIndicator } from '../../components/StatusBadge';

export const GroupOrderPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    groups,
    restaurants,
    slots,
    menuItems,
    createGroupOrder,
    addItemToGroup,
    confirmGroupOrder,
    notify,
  } = useLectureGap();

  const [selectedGroupId, setSelectedGroupId] = useState<string>(groups[0]?.id ?? '');
  const [newGroupName, setNewGroupName] = useState('');
  const [newRestId, setNewRestId] = useState(restaurants[0]?.id ?? '');
  const [newSlotId, setNewSlotId] = useState(
    slots.find((s) => s.restaurantId === restaurants[0]?.id && getSlotStatus(s) === 'OPEN')?.id ?? ''
  );
  const [demoClassmate, setDemoClassmate] = useState('Anmol Mishra');

  const activeGroup = groups.find((g) => g.id === selectedGroupId) ?? groups[0];
  const groupRest = restaurants.find((r) => r.id === activeGroup?.restaurantId);
  const groupSlot = slots.find((s) => s.id === activeGroup?.slotId);
  const groupMenu = menuItems.filter((m) => m.restaurantId === activeGroup?.restaurantId);

  const handleCreateGroup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGroupName.trim() || !newRestId || !newSlotId) return;
    const created = createGroupOrder(newGroupName.trim(), newRestId, newSlotId);
    setSelectedGroupId(created.id);
    setNewGroupName('');
  };

  const restSlots = slots.filter((s) => s.restaurantId === newRestId && getSlotStatus(s) === 'OPEN');

  const totals = activeGroup ? calculateOrderTotals(activeGroup.items) : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#202124]">
          Break Together — Group Ordering
        </h1>
        <p className="text-sm text-[#777777]">
          Pool your break order with classmates into a single scheduled batch & pickup slot.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Group Selector & Create New */}
        <div className="lg:col-span-4 space-y-5">
          <div className="rounded-2xl bg-white p-4 border border-orange-100 shadow-xs space-y-3">
            <h2 className="font-display text-sm font-bold text-[#202124]">Active Squads</h2>
            {groups.map((g) => {
              const r = restaurants.find((rest) => rest.id === g.restaurantId);
              const selected = activeGroup?.id === g.id;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setSelectedGroupId(g.id)}
                  className={`w-full rounded-xl border p-3 text-left transition-all cursor-pointer ${
                    selected
                      ? 'border-[#FC8019] bg-[#FFF3E8]'
                      : 'border-slate-200 hover:border-orange-200'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#202124]">{g.name}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        g.status === 'CONFIRMED'
                          ? 'bg-emerald-50 text-[#198754]'
                          : 'bg-orange-100 text-[#E36B09]'
                      }`}
                    >
                      {g.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#777777] mt-0.5">
                    {r?.name} • Code: <strong>{g.inviteCode}</strong>
                  </p>
                </button>
              );
            })}
          </div>

          <form
            onSubmit={handleCreateGroup}
            className="rounded-2xl bg-white p-4 border border-orange-100 shadow-xs space-y-3"
          >
            <h2 className="font-display text-sm font-bold text-[#202124] flex items-center gap-1.5">
              <Plus className="h-4 w-4 text-[#FC8019]" /> Start New Group Order
            </h2>
            <input
              type="text"
              placeholder="Squad Name (e.g. Lab Group 4)"
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
              required
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <select
              value={newRestId}
              onChange={(e) => {
                const rid = e.target.value;
                setNewRestId(rid);
                const firstOpen = slots.find(
                  (s) => s.restaurantId === rid && getSlotStatus(s) === 'OPEN'
                );
                setNewSlotId(firstOpen?.id ?? '');
              }}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              {restaurants.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
            <select
              value={newSlotId}
              onChange={(e) => setNewSlotId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              {restSlots.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label} ({getRemainingCapacity(s)} spots left)
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="w-full rounded-xl bg-[#202124] py-2.5 text-xs font-bold text-white hover:bg-black cursor-pointer"
            >
              Create Invite Code
            </button>
          </form>
        </div>

        {/* Right: Active Group Details */}
        {activeGroup && (
          <div className="lg:col-span-8 space-y-5">
            <div className="rounded-2xl bg-white p-5 border border-orange-100 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-xl font-bold text-[#202124]">
                      {activeGroup.name}
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(activeGroup.inviteCode);
                        notify('info', `Copied code ${activeGroup.inviteCode}`);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-orange-50 px-2.5 py-1 text-xs font-bold text-[#FC8019] border border-orange-200 cursor-pointer"
                    >
                      <Copy className="h-3 w-3" /> {activeGroup.inviteCode}
                    </button>
                  </div>
                  <p className="text-xs text-[#777777] mt-1">
                    {groupRest?.name} • Shared Slot: <strong>{groupSlot?.label}</strong>
                  </p>
                </div>
                {groupSlot && (
                  <SlotStatusBadge
                    status={getSlotStatus(groupSlot)}
                    remaining={getRemainingCapacity(groupSlot)}
                  />
                )}
              </div>

              {/* Members */}
              <div className="flex flex-wrap items-center gap-2">
                <Users className="h-4 w-4 text-[#777777]" />
                {activeGroup.members.map((m) => (
                  <span
                    key={m.id}
                    className="rounded-full bg-[#FFF9F4] border border-orange-100 px-3 py-1 text-xs font-semibold text-[#202124]"
                  >
                    {m.name} {m.isHost ? '(Host)' : ''}
                  </span>
                ))}
              </div>

              {/* Simulate Classmate Adding Item */}
              {activeGroup.status === 'OPEN' && (
                <div className="rounded-xl bg-[#FFF9F4] p-4 border border-orange-100 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#202124]">
                      Add Items as Classmate
                    </p>
                    <select
                      value={demoClassmate}
                      onChange={(e) => setDemoClassmate(e.target.value)}
                      className="rounded-lg border border-orange-200 bg-white px-2.5 py-1 text-xs font-semibold"
                    >
                      <option value="Team Starforge">Team Starforge (Host)</option>
                      <option value="Anmol Mishra">Anmol Mishra</option>
                      <option value="Anamika Singh">Anamika Singh</option>
                      <option value="Prathamesh">Prathamesh</option>
                      <option value="Zaara">Zaara</option>
                    </select>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {groupMenu.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between rounded-xl bg-white p-2.5 border border-slate-100"
                      >
                        <div className="flex items-center gap-2">
                          <VegIndicator isVeg={item.isVeg} />
                          <div>
                            <p className="text-xs font-bold text-[#202124]">{item.name}</p>
                            <p className="text-[11px] text-[#777777]">₹{item.price}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => addItemToGroup(activeGroup.id, item, demoClassmate)}
                          className="rounded-lg bg-[#FC8019] px-2.5 py-1 text-xs font-bold text-white hover:bg-[#E36B09] cursor-pointer"
                        >
                          + Add
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Combined Cart */}
              <div className="space-y-2 pt-2">
                <h3 className="text-sm font-bold text-[#202124] flex items-center gap-1.5">
                  <ShoppingBag className="h-4 w-4 text-[#FC8019]" />
                  Combined Squad Cart ({activeGroup.items.length} entries)
                </h3>
                {activeGroup.items.map((item, idx) => (
                  <div
                    key={`${item.menuItemId}-${idx}`}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2 text-xs"
                  >
                    <div>
                      <span className="font-bold text-[#202124]">
                        {item.quantity}x {item.name}
                      </span>
                      <span className="text-[#777777] ml-2">added by {item.addedBy}</span>
                    </div>
                    <span className="font-bold text-[#202124]">₹{item.price * item.quantity}</span>
                  </div>
                ))}
              </div>

              {activeGroup.status === 'OPEN' && totals && (
                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
                  <div>
                    <p className="text-xs text-[#777777]">Combined Total (incl. ₹{totals.discount} squad discount)</p>
                    <p className="text-xl font-extrabold text-[#202124]">₹{totals.totalAmount}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const order = confirmGroupOrder(activeGroup.id, 'UPI_SIMULATED');
                      if (order) navigate(`/student/orders/${order.id}`);
                    }}
                    className="rounded-2xl bg-[#FC8019] px-6 py-3 text-sm font-bold text-white hover:bg-[#E36B09] cursor-pointer"
                  >
                    Confirm Group Order • ₹{totals.totalAmount}
                  </button>
                </div>
              )}

              {activeGroup.status === 'CONFIRMED' && activeGroup.orderId && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 flex items-center justify-between">
                  <span className="text-xs font-bold text-[#198754] flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4" /> Group Order Confirmed ({activeGroup.orderId})
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate(`/student/orders/${activeGroup.orderId}`)}
                    className="text-xs font-bold text-[#FC8019] hover:underline cursor-pointer"
                  >
                    Track Live Order →
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
