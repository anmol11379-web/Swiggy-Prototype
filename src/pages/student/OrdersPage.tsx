import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  Clock,
  MapPin,
  PackageCheck,
  QrCode,
  XCircle,
} from 'lucide-react';
import { useLectureGap } from '../../store/LectureGapContext';
import type { OrderStatus } from '../../types';
import { OrderStatusBadge } from '../../components/StatusBadge';

const STEPS: { status: OrderStatus; label: string }[] = [
  { status: 'PLACED', label: 'Order Placed' },
  { status: 'ACCEPTED', label: 'Restaurant Accepted' },
  { status: 'PREPARING', label: 'Preparing' },
  { status: 'READY', label: 'Ready for Pickup' },
  { status: 'COLLECTED', label: 'Collected' },
];

export const OrdersPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const { orders, currentUser, campuses, selectedCampusId, updateOrderStatus } = useLectureGap();

  const campus = campuses.find((c) => c.id === selectedCampusId) ?? campuses[0];
  const studentOrders = orders.filter(
    (o) => o.studentId === currentUser.id || o.id === orderId
  );
  const activeOrder =
    orders.find((o) => o.id === orderId) ?? studentOrders[0];

  const pickupPoint = campus.pickupPoints.find((p) => p.id === activeOrder?.pickupPointId);

  const currentStepIndex = activeOrder
    ? STEPS.findIndex((s) => s.status === activeOrder.status)
    : -1;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#202124]">
          Live Order Tracking & Pickup QR
        </h1>
        <p className="text-sm text-[#777777]">
          Real-time preparation updates synced with the campus restaurant partner dashboard.
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-2xl bg-white p-10 text-center border border-orange-100">
          <p className="font-bold">No orders found</p>
          <Link to="/student/restaurants" className="text-sm text-[#FC8019] font-semibold mt-2 inline-block">
            Order for your next break →
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: Order List */}
          <div className="lg:col-span-4 space-y-2.5">
            {studentOrders.map((o) => (
              <Link
                key={o.id}
                to={`/student/orders/${o.id}`}
                className={`block rounded-2xl border p-4 transition-all ${
                  activeOrder?.id === o.id
                    ? 'border-[#FC8019] bg-[#FFF3E8] shadow-xs'
                    : 'border-orange-100 bg-white hover:border-orange-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold text-[#202124]">{o.id}</span>
                  <OrderStatusBadge status={o.status} />
                </div>
                <p className="text-xs font-semibold text-[#555555] mt-1">{o.restaurantName}</p>
                <p className="text-[11px] text-[#777777] mt-0.5">
                  {o.slotLabel} • ₹{o.totalAmount}
                </p>
              </Link>
            ))}
          </div>

          {/* Right: Active Order Detail + QR */}
          {activeOrder && (
            <div className="lg:col-span-8 space-y-5">
              <div className="rounded-3xl bg-white p-6 border border-orange-100 shadow-xs space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h2 className="font-display text-2xl font-extrabold text-[#202124]">
                        Order {activeOrder.id}
                      </h2>
                      <OrderStatusBadge status={activeOrder.status} />
                    </div>
                    <p className="text-sm text-[#777777] mt-1">
                      {activeOrder.restaurantName} • Hostel: <strong>{activeOrder.studentHostel}</strong> • Pickup Slot: <strong>{activeOrder.slotLabel}</strong>
                    </p>
                  </div>

                  {['PLACED', 'ACCEPTED'].includes(activeOrder.status) && (
                    <button
                      type="button"
                      onClick={() => updateOrderStatus(activeOrder.id, 'CANCELLED')}
                      className="rounded-xl border border-red-200 px-3.5 py-2 text-xs font-bold text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      Cancel Order
                    </button>
                  )}
                </div>

                {/* Progress Timeline */}
                {activeOrder.status === 'CANCELLED' || activeOrder.status === 'REJECTED' ? (
                  <div className="rounded-2xl bg-red-50 border border-red-200 p-4 flex items-center gap-3 text-red-700">
                    <XCircle className="h-5 w-5 shrink-0" />
                    <div>
                      <p className="text-sm font-bold">Order {activeOrder.status}</p>
                      <p className="text-xs">
                        {activeOrder.rejectionReason ?? 'Slot capacity was released.'}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-5 gap-2">
                    {STEPS.map((step, idx) => {
                      const done = idx <= currentStepIndex;
                      const current = idx === currentStepIndex;
                      return (
                        <div key={step.status} className="space-y-1.5">
                          <div
                            className={`h-2 rounded-full transition-all ${
                              done ? 'bg-[#FC8019]' : 'bg-slate-200'
                            }`}
                          />
                          <p
                            className={`text-[11px] font-semibold leading-tight ${
                              current
                                ? 'text-[#FC8019]'
                                : done
                                ? 'text-[#202124]'
                                : 'text-slate-400'
                            }`}
                          >
                            {step.label}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* QR Pickup Card when READY */}
                {activeOrder.status === 'READY' && (
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 flex flex-col sm:flex-row items-center gap-6">
                    <div className="rounded-2xl bg-white p-3 shadow-xs border border-emerald-100">
                      <QRCodeSVG
                        value={activeOrder.qrToken}
                        size={132}
                        fgColor="#202124"
                        level="M"
                      />
                    </div>
                    <div className="space-y-2 text-center sm:text-left">
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-[#198754] px-3 py-1 text-xs font-bold text-white">
                        <QrCode className="h-3.5 w-3.5" /> Ready for Pickup!
                      </div>
                      <h3 className="font-display text-lg font-bold text-[#202124]">
                        Show this QR at {activeOrder.pickupPointName}
                      </h3>
                      <p className="text-xs text-[#555555]">
                        Token: <strong className="font-mono">{activeOrder.qrToken}</strong> • Window: {activeOrder.slotLabel}
                      </p>
                      <p className="text-xs text-[#198754] font-medium">
                        {pickupPoint?.instructions ?? 'Present QR code to the pickup counter staff.'}
                      </p>
                    </div>
                  </div>
                )}

                {activeOrder.status === 'COLLECTED' && (
                  <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 flex items-center gap-3 text-slate-700">
                    <PackageCheck className="h-5 w-5 text-[#198754]" />
                    <div>
                      <p className="text-sm font-bold">Order Collected</p>
                      <p className="text-xs text-[#777777]">
                        Verified via QR token {activeOrder.qrToken}. Enjoy your break!
                      </p>
                    </div>
                  </div>
                )}

                {/* Pickup Info & Items */}
                <div className="grid gap-4 sm:grid-cols-2 pt-2 border-t border-slate-100">
                  <div className="rounded-xl bg-[#FFF9F4] p-4 space-y-1.5">
                    <p className="text-xs font-bold text-[#777777] uppercase flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#FC8019]" /> Pickup Location
                    </p>
                    <p className="text-sm font-bold text-[#202124]">{activeOrder.pickupPointName}</p>
                    <p className="text-xs text-[#555555] flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {activeOrder.slotLabel}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#FFF9F4] p-4 space-y-1.5">
                    <p className="text-xs font-bold text-[#777777] uppercase">Order Summary</p>
                    {activeOrder.items.map((item, i) => (
                      <div key={i} className="flex justify-between text-xs text-[#202124]">
                        <span>
                          {item.quantity}x {item.name}
                        </span>
                        <span className="font-semibold">₹{item.price * item.quantity}</span>
                      </div>
                    ))}
                    <div className="flex justify-between border-t border-orange-100 pt-1.5 text-sm font-extrabold text-[#202124]">
                      <span>Total ({activeOrder.paymentStatus.replace('_', ' ')})</span>
                      <span>₹{activeOrder.totalAmount}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
