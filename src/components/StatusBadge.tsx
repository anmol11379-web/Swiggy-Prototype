import React from 'react';
import type { OrderStatus, SlotStatus } from '../types';

export const VegIndicator: React.FC<{ isVeg: boolean }> = ({ isVeg }) => (
  <span
    title={isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
    className={`inline-flex h-4 w-4 items-center justify-center rounded-sm border ${
      isVeg ? 'border-[#198754]' : 'border-[#DC3545]'
    }`}
  >
    <span
      className={`h-2 w-2 rounded-full ${isVeg ? 'bg-[#198754]' : 'bg-[#DC3545]'}`}
    />
  </span>
);

const ORDER_STATUS_STYLES: Record<OrderStatus, string> = {
  PLACED: 'bg-amber-50 text-amber-800 border-amber-200',
  ACCEPTED: 'bg-blue-50 text-blue-800 border-blue-200',
  PREPARING: 'bg-orange-50 text-[#E36B09] border-orange-200',
  READY: 'bg-emerald-50 text-[#198754] border-emerald-200',
  COLLECTED: 'bg-slate-100 text-slate-700 border-slate-200',
  REJECTED: 'bg-red-50 text-red-700 border-red-200',
  CANCELLED: 'bg-red-50 text-red-700 border-red-200',
};

export const OrderStatusBadge: React.FC<{ status: OrderStatus }> = ({ status }) => (
  <span
    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${ORDER_STATUS_STYLES[status]}`}
  >
    {status === 'READY' && (
      <span className="h-1.5 w-1.5 rounded-full bg-[#198754] animate-pulse" />
    )}
    {status.replace('_', ' ')}
  </span>
);

export const SlotStatusBadge: React.FC<{ status: SlotStatus; remaining: number }> = ({
  status,
  remaining,
}) => {
  if (status === 'PAUSED') {
    return (
      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
        Paused
      </span>
    );
  }
  if (status === 'FULL') {
    return (
      <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-600">
        Fully Booked
      </span>
    );
  }
  if (remaining <= 2) {
    return (
      <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-[#B77900]">
        Only {remaining} {remaining === 1 ? 'spot' : 'spots'} left
      </span>
    );
  }
  return (
    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-[#198754]">
      {remaining} spots open
    </span>
  );
};
