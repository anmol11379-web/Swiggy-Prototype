import React from 'react';
import { Building2, CheckCircle2 } from 'lucide-react';
import { VIT_BHOPAL_HOSTELS } from '../data/seed';
import type { HostelId } from '../types';

interface HostelSelectorProps {
  selectedHostel: HostelId | null;
  onSelect: (hostel: HostelId) => void;
  compact?: boolean;
}

export const HostelSelector: React.FC<HostelSelectorProps> = ({
  selectedHostel,
  onSelect,
  compact = false,
}) => {
  const boysHostels = VIT_BHOPAL_HOSTELS.filter((h) => h.category === 'Boys');
  const girlsHostels = VIT_BHOPAL_HOSTELS.filter((h) => h.category === 'Girls');

  return (
    <div className="space-y-5">
      {/* Boys' Hostels */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-[#FC8019]" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#555555]">
            Boys&apos; Hostels
          </h3>
        </div>
        <div className={`grid gap-2.5 ${compact ? 'grid-cols-4' : 'grid-cols-2 sm:grid-cols-4'}`}>
          {boysHostels.map((h) => {
            const active = selectedHostel === h.id;
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => onSelect(h.id)}
                className={`relative flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[#FC8019] bg-[#FFF3E8] ring-2 ring-[#FC8019]/20'
                    : 'border-slate-200 bg-white hover:border-orange-200'
                }`}
              >
                <div>
                  <p className="text-sm font-extrabold text-[#202124]">{h.id}</p>
                  {!compact && (
                    <p className="text-[11px] text-[#777777]">{h.name}</p>
                  )}
                </div>
                {active && <CheckCircle2 className="h-4 w-4 text-[#FC8019] shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Girls' Hostels */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2">
          <Building2 className="h-4 w-4 text-[#FC8019]" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#555555]">
            Girls&apos; Hostels
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {girlsHostels.map((h) => {
            const active = selectedHostel === h.id;
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => onSelect(h.id)}
                className={`relative flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                  active
                    ? 'border-[#FC8019] bg-[#FFF3E8] ring-2 ring-[#FC8019]/20'
                    : 'border-slate-200 bg-white hover:border-orange-200'
                }`}
              >
                <div>
                  <p className="text-sm font-extrabold text-[#202124]">{h.id}</p>
                  {!compact && (
                    <p className="text-[11px] text-[#777777]">{h.name}</p>
                  )}
                </div>
                {active && <CheckCircle2 className="h-4 w-4 text-[#FC8019] shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
