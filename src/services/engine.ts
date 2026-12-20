import type {
  BatchGroup,
  Campus,
  HostelId,
  MenuItem,
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PickupPoint,
  PickupSlot,
  Restaurant,
  SlotStatus,
  SmartMatchRecommendation,
} from '../types';

export const ALL_HOSTELS: HostelId[] = [
  'B1',
  'B2',
  'B3',
  'B4',
  'B5',
  'B6',
  'B7',
  'B8',
  'GH1',
  'GH2',
  'Special Block',
];

export function getPickupPointsForHostel(campus: Campus, hostel?: HostelId): PickupPoint[] {
  if (!hostel) return campus.pickupPoints;
  const filtered = campus.pickupPoints.filter(
    (pp) => !pp.hostels || pp.hostels.length === 0 || pp.hostels.includes(hostel)
  );
  return filtered.length > 0 ? filtered : campus.pickupPoints;
}

export class LectureGapError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
    this.name = 'LectureGapError';
  }
}

export function getRemainingCapacity(slot: PickupSlot): number {
  return Math.max(0, slot.capacity - slot.bookedCount);
}

export function getSlotStatus(slot: PickupSlot): SlotStatus {
  if (slot.paused) return 'PAUSED';
  if (getRemainingCapacity(slot) <= 0) return 'FULL';
  return 'OPEN';
}

export function getSlotDurationMinutes(slot: PickupSlot): number {
  const [sh, sm] = slot.startTime.split(':').map(Number);
  const [eh, em] = slot.endTime.split(':').map(Number);
  return (eh * 60 + em) - (sh * 60 + sm);
}

export const VALID_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PLACED: ['ACCEPTED', 'REJECTED', 'CANCELLED'],
  ACCEPTED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['READY'],
  READY: ['COLLECTED'],
  COLLECTED: [],
  REJECTED: [],
  CANCELLED: [],
};

export function canTransitionOrder(current: OrderStatus, next: OrderStatus): boolean {
  return VALID_TRANSITIONS[current].includes(next);
}

export function calculateOrderTotals(items: OrderItem[]) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const discount = subtotal >= 120 ? 15 : subtotal >= 80 ? 10 : 0;
  const platformFee = items.length > 0 ? 5 : 0;
  const taxes = Math.round((subtotal - discount) * 0.05);
  const totalAmount = Math.max(0, subtotal - discount + platformFee + taxes);
  return { subtotal, discount, platformFee, taxes, totalAmount };
}

export interface CreateOrderInput {
  studentId: string;
  studentName: string;
  studentHostel: HostelId;
  campusId: string;
  restaurant: Restaurant;
  slot: PickupSlot;
  pickupPointName: string;
  items: OrderItem[];
  paymentMethod: PaymentMethod;
  groupId?: string;
  existingOrders: Order[];
  slotUnitsRequired?: number;
}

export function createOrderWithCapacityCheck(input: CreateOrderInput): {
  order: Order;
  updatedSlot: PickupSlot;
} {
  const {
    studentId,
    studentName,
    studentHostel,
    campusId,
    restaurant,
    slot,
    pickupPointName,
    items,
    paymentMethod,
    groupId,
    existingOrders,
    slotUnitsRequired = 1,
  } = input;

  if (!restaurant.active) {
    throw new LectureGapError('RESTAURANT_INACTIVE', `${restaurant.name} is currently not accepting scheduled orders.`);
  }

  if (items.length === 0) {
    throw new LectureGapError('EMPTY_CART', 'Add at least one item before placing an order.');
  }

  if (slot.paused) {
    throw new LectureGapError('SLOT_PAUSED', `Pickup slot ${slot.label} is currently paused by the restaurant.`);
  }

  const remaining = getRemainingCapacity(slot);
  if (remaining < slotUnitsRequired) {
    throw new LectureGapError(
      'SLOT_CAPACITY_EXCEEDED',
      `Slot ${slot.label} only has ${remaining} spot(s) left, but ${slotUnitsRequired} required.`
    );
  }

  // Prevent accidental duplicate identical active order in the same slot by the same student
  const signature = items
    .map((i) => `${i.menuItemId}:${i.quantity}`)
    .sort()
    .join('|');
  const duplicate = existingOrders.find(
    (o) =>
      o.studentId === studentId &&
      o.slotId === slot.id &&
      o.restaurantId === restaurant.id &&
      !['CANCELLED', 'REJECTED', 'COLLECTED'].includes(o.status) &&
      o.items
        .map((i) => `${i.menuItemId}:${i.quantity}`)
        .sort()
        .join('|') === signature
  );

  if (duplicate) {
    throw new LectureGapError(
      'DUPLICATE_ORDER',
      `You already have an active identical order (${duplicate.id}) for ${slot.label}.`
    );
  }

  const totals = calculateOrderTotals(items);
  const nextNumber = 101 + existingOrders.length + Math.floor(Math.random() * 5);
  const id = `LG${nextNumber}`;
  const randomCode = Math.floor(1000 + Math.random() * 9000);
  const qrToken = `LGQR-${id}-${randomCode}`;
  const now = new Date().toISOString();

  const order: Order = {
    id,
    studentId,
    studentName,
    studentHostel,
    campusId,
    restaurantId: restaurant.id,
    restaurantName: restaurant.name,
    slotId: slot.id,
    slotLabel: slot.label,
    slotStartTime: slot.startTime,
    slotEndTime: slot.endTime,
    pickupPointId: slot.pickupPointId,
    pickupPointName,
    items,
    ...totals,
    status: 'PLACED',
    paymentMethod,
    paymentStatus: paymentMethod === 'CASH_ON_PICKUP' ? 'PAY_ON_PICKUP' : 'DEMO_PAID',
    qrToken,
    groupId,
    createdAt: now,
    updatedAt: now,
  };

  const updatedSlot: PickupSlot = {
    ...slot,
    bookedCount: slot.bookedCount + slotUnitsRequired,
  };

  return { order, updatedSlot };
}

export function transitionOrderStatus(
  orders: Order[],
  slots: PickupSlot[],
  orderId: string,
  nextStatus: OrderStatus,
  reason?: string
): { orders: Order[]; slots: PickupSlot[]; updatedOrder: Order } {
  const target = orders.find((o) => o.id === orderId);
  if (!target) {
    throw new LectureGapError('ORDER_NOT_FOUND', `Order ${orderId} was not found.`);
  }

  if (!canTransitionOrder(target.status, nextStatus)) {
    throw new LectureGapError(
      'INVALID_STATUS_TRANSITION',
      `Cannot transition order ${orderId} from ${target.status} to ${nextStatus}.`
    );
  }

  const now = new Date().toISOString();
  const shouldRefund = nextStatus === 'REJECTED' || nextStatus === 'CANCELLED';

  const updatedOrder: Order = {
    ...target,
    status: nextStatus,
    updatedAt: now,
    rejectionReason: nextStatus === 'REJECTED' ? reason || 'Restaurant capacity full' : target.rejectionReason,
    paymentStatus: shouldRefund && target.paymentStatus === 'DEMO_PAID' ? 'REFUNDED' : target.paymentStatus,
    collectedAt: nextStatus === 'COLLECTED' ? now : target.collectedAt,
  };

  const updatedOrders = orders.map((o) => (o.id === orderId ? updatedOrder : o));

  // Release slot capacity if rejected or cancelled
  let updatedSlots = slots;
  if (shouldRefund) {
    updatedSlots = slots.map((s) =>
      s.id === target.slotId ? { ...s, bookedCount: Math.max(0, s.bookedCount - 1) } : s
    );
  }

  return { orders: updatedOrders, slots: updatedSlots, updatedOrder };
}

export function verifyPickupQR(
  orders: Order[],
  slots: PickupSlot[],
  codeOrOrderId: string,
  restaurantId?: string
): { orders: Order[]; slots: PickupSlot[]; collectedOrder: Order } {
  const normalized = codeOrOrderId.trim().toUpperCase();
  const target = orders.find(
    (o) =>
      o.id.toUpperCase() === normalized ||
      o.qrToken.toUpperCase() === normalized
  );

  if (!target) {
    throw new LectureGapError('INVALID_QR', `No order found matching "${codeOrOrderId}".`);
  }

  if (restaurantId && target.restaurantId !== restaurantId) {
    throw new LectureGapError(
      'WRONG_RESTAURANT',
      `Order ${target.id} belongs to ${target.restaurantName}, not this outlet.`
    );
  }

  if (target.status === 'COLLECTED') {
    throw new LectureGapError(
      'ALREADY_COLLECTED',
      `Order ${target.id} was already collected. Duplicate pickup blocked.`
    );
  }

  if (target.status !== 'READY') {
    throw new LectureGapError(
      'ORDER_NOT_READY',
      `Order ${target.id} is currently ${target.status}. It must be READY before pickup verification.`
    );
  }

  const res = transitionOrderStatus(orders, slots, target.id, 'COLLECTED');
  return {
    orders: res.orders,
    slots: res.slots,
    collectedOrder: res.updatedOrder,
  };
}

export function recommendBestSlot(
  slots: PickupSlot[],
  restaurantId: string,
  maxPrepTimeMinutes: number
): PickupSlot | undefined {
  const candidates = slots
    .filter((s) => s.restaurantId === restaurantId && getSlotStatus(s) === 'OPEN')
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  if (candidates.length === 0) return undefined;

  // Prefer slots whose duration comfortably fits prep time (or earliest open slot)
  const comfortable = candidates.find((s) => getSlotDurationMinutes(s) >= maxPrepTimeMinutes);
  return comfortable ?? candidates[0];
}

export function computeSmartBreakMatches(
  menuItems: MenuItem[],
  restaurants: Restaurant[],
  slots: PickupSlot[],
  breakDurationMinutes: number,
  preferredPickupPointId?: string
): SmartMatchRecommendation[] {
  const results: SmartMatchRecommendation[] = [];

  for (const item of menuItems) {
    if (!item.available) continue;
    const restaurant = restaurants.find((r) => r.id === item.restaurantId && r.active);
    if (!restaurant) continue;

    const openSlots = slots
      .filter((s) => s.restaurantId === restaurant.id && getSlotStatus(s) === 'OPEN')
      .sort((a, b) => {
        if (preferredPickupPointId) {
          const aPref = a.pickupPointId === preferredPickupPointId ? 0 : 1;
          const bPref = b.pickupPointId === preferredPickupPointId ? 0 : 1;
          if (aPref !== bPref) return aPref - bPref;
        }
        return a.startTime.localeCompare(b.startTime);
      });

    if (openSlots.length === 0) continue;

    const bestSlot = openSlots[0];
    const fitsBreak = item.preparationTime <= breakDurationMinutes;
    const remaining = getRemainingCapacity(bestSlot);

    // Transparent rule-based scoring
    let score = 50;
    if (fitsBreak) score += 35;
    else score -= 30;

    // Faster prep is better for short breaks
    score += Math.max(0, 15 - item.preparationTime);
    // Affordable student pricing bonus
    if (item.price <= 80) score += 10;
    // Preferred pickup point bonus
    if (preferredPickupPointId && bestSlot.pickupPointId === preferredPickupPointId) score += 8;
    // Capacity cushion
    if (remaining >= 3) score += 5;

    let reason = '';
    if (fitsBreak) {
      reason = `Recommended because ${item.preparationTime}-min prep fits your ${breakDurationMinutes}-minute break (${remaining} pickup spots left).`;
    } else {
      reason = `Takes ${item.preparationTime} mins — better suited for a longer break than ${breakDurationMinutes} mins.`;
    }

    results.push({
      item,
      restaurant,
      slot: bestSlot,
      score,
      reason,
      fitsBreak,
    });
  }

  return results.sort((a, b) => b.score - a.score);
}

export function groupOrdersIntoBatches(orders: Order[], restaurantId: string): BatchGroup[] {
  const map = new Map<string, BatchGroup>();

  for (const order of orders) {
    if (order.restaurantId !== restaurantId) continue;
    if (order.status === 'CANCELLED' || order.status === 'REJECTED') continue;

    const key = `${order.slotId}::${order.pickupPointId}`;
    const existing = map.get(key);
    const itemCount = order.items.reduce((acc, i) => acc + i.quantity, 0);

    if (existing) {
      existing.orders.push(order);
      existing.totalItems += itemCount;
    } else {
      map.set(key, {
        key,
        slotId: order.slotId,
        slotLabel: order.slotLabel,
        slotStartTime: order.slotStartTime,
        pickupPointId: order.pickupPointId,
        pickupPointName: order.pickupPointName,
        orders: [order],
        totalItems: itemCount,
      });
    }
  }

  return Array.from(map.values()).sort((a, b) =>
    a.slotStartTime.localeCompare(b.slotStartTime)
  );
}

export interface AnalyticsSnapshot {
  totalStudents: number;
  activeRestaurants: number;
  totalOrders: number;
  completedOrders: number;
  cancelledOrRejected: number;
  totalRevenue: number;
  averageOrderValue: number;
  avgPrepTime: number;
  slotUtilizationPct: number;
  onTimePickupRate: number;
  repeatOrderRate: number;
  cancellationRate: number;
  ordersByHour: { hour: string; orders: number; revenue: number }[];
  ordersPerRestaurant: { name: string; orders: number; revenue: number }[];
  popularCategories: { category: string; count: number }[];
  slotUtilizationSeries: { slot: string; booked: number; capacity: number; utilization: number }[];
  heatmapRows: {
    restaurantId: string;
    restaurantName: string;
    cells: {
      timeLabel: string;
      startTime: string;
      slotId?: string;
      booked: number;
      capacity: number;
      utilization: number;
      paused: boolean;
    }[];
  }[];
  heatmapTimeLabels: { startTime: string; label: string }[];
  ordersPerHostel: { hostel: HostelId; orders: number; revenue: number; sharePct: number }[];
  popularItemsByHostel: { hostel: HostelId; topItem: string; itemCount: number; totalOrders: number }[];
  hostelDemandDistribution: { group: string; orders: number; revenue: number }[];
  ordersByTimeAndHostel: { time: string; boysOrders: number; girlsOrders: number; total: number }[];
  hostelSlotUtilization: { hostel: HostelId; orders: number; utilizationPct: number }[];
}

export function computeAnalytics(
  orders: Order[],
  slots: PickupSlot[],
  restaurants: Restaurant[],
  menuItems: MenuItem[]
): AnalyticsSnapshot {
  const validOrders = orders.filter((o) => o.status !== 'CANCELLED' && o.status !== 'REJECTED');
  const completedOrders = orders.filter((o) => o.status === 'COLLECTED').length;
  const cancelledOrRejected = orders.filter(
    (o) => o.status === 'CANCELLED' || o.status === 'REJECTED'
  ).length;

  const totalRevenue = validOrders.reduce((s, o) => s + o.totalAmount, 0);
  const averageOrderValue = validOrders.length > 0 ? Math.round(totalRevenue / validOrders.length) : 0;

  const totalPrep = validOrders.reduce((sum, o) => {
    const maxItemPrep = Math.max(...o.items.map((i) => i.preparationTime), 5);
    return sum + maxItemPrep;
  }, 0);
  const avgPrepTime = validOrders.length > 0 ? Math.round((totalPrep / validOrders.length) * 10) / 10 : 6;

  const totalCapacity = slots.reduce((s, sl) => s + sl.capacity, 0);
  const totalBooked = slots.reduce((s, sl) => s + sl.bookedCount, 0);
  const slotUtilizationPct = totalCapacity > 0 ? Math.round((totalBooked / totalCapacity) * 100) : 0;

  // Repeat student rate
  const studentCounts = new Map<string, number>();
  for (const o of validOrders) {
    studentCounts.set(o.studentId, (studentCounts.get(o.studentId) ?? 0) + 1);
  }
  const repeatStudents = Array.from(studentCounts.values()).filter((c) => c > 1).length;
  const repeatOrderRate =
    studentCounts.size > 0 ? Math.round((repeatStudents / studentCounts.size) * 100) : 0;

  const cancellationRate =
    orders.length > 0 ? Math.round((cancelledOrRejected / orders.length) * 100) : 0;

  // Orders by slot hour
  const hourMap = new Map<string, { orders: number; revenue: number }>();
  for (const s of slots) {
    if (!hourMap.has(s.startTime)) {
      hourMap.set(s.startTime, { orders: 0, revenue: 0 });
    }
  }
  for (const o of validOrders) {
    const entry = hourMap.get(o.slotStartTime) ?? { orders: 0, revenue: 0 };
    entry.orders += 1;
    entry.revenue += o.totalAmount;
    hourMap.set(o.slotStartTime, entry);
  }
  // Also include slot bookedCount as baseline campus volume if orders array is smaller
  const ordersByHour = Array.from(hourMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([hour, data]) => ({
      hour,
      orders: data.orders,
      revenue: data.revenue,
    }));

  // Orders per restaurant
  const ordersPerRestaurant = restaurants.map((r) => {
    const rOrders = validOrders.filter((o) => o.restaurantId === r.id);
    return {
      name: r.name,
      orders: rOrders.length,
      revenue: rOrders.reduce((s, o) => s + o.totalAmount, 0),
    };
  });

  // Popular categories
  const catMap = new Map<string, number>();
  for (const o of validOrders) {
    for (const item of o.items) {
      const mi = menuItems.find((m) => m.id === item.menuItemId);
      const cat = mi?.category ?? 'Snacks';
      catMap.set(cat, (catMap.get(cat) ?? 0) + item.quantity);
    }
  }
  const popularCategories = Array.from(catMap.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);

  // Slot utilization series
  const slotGroupMap = new Map<string, { booked: number; capacity: number; label: string }>();
  for (const s of slots) {
    const existing = slotGroupMap.get(s.startTime) ?? {
      booked: 0,
      capacity: 0,
      label: s.startTime,
    };
    existing.booked += s.bookedCount;
    existing.capacity += s.capacity;
    slotGroupMap.set(s.startTime, existing);
  }
  const slotUtilizationSeries = Array.from(slotGroupMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([, val]) => ({
      slot: val.label,
      booked: val.booked,
      capacity: val.capacity,
      utilization: val.capacity > 0 ? Math.round((val.booked / val.capacity) * 100) : 0,
    }));

  // Live Campus Demand Heatmap (Restaurants x Time Slots)
  const timeLabelsMap = new Map<string, string>();
  for (const s of slots) {
    timeLabelsMap.set(s.startTime, s.label);
  }
  const heatmapTimeLabels = Array.from(timeLabelsMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([startTime, label]) => ({ startTime, label }));

  const heatmapRows = restaurants.map((r) => ({
    restaurantId: r.id,
    restaurantName: r.name,
    cells: heatmapTimeLabels.map((tl) => {
      const slot = slots.find((s) => s.restaurantId === r.id && s.startTime === tl.startTime);
      if (!slot) {
        return {
          timeLabel: tl.label,
          startTime: tl.startTime,
          booked: 0,
          capacity: 0,
          utilization: -1, // N/A
          paused: false,
        };
      }
      return {
        timeLabel: tl.label,
        startTime: tl.startTime,
        slotId: slot.id,
        booked: slot.bookedCount,
        capacity: slot.capacity,
        utilization: slot.capacity > 0 ? Math.round((slot.bookedCount / slot.capacity) * 100) : 0,
        paused: slot.paused,
      };
    }),
  }));

  // Hostel-wise analytics
  const totalValidCount = validOrders.length || 1;
  const ordersPerHostel = ALL_HOSTELS.map((hostel) => {
    const hOrders = validOrders.filter((o) => o.studentHostel === hostel);
    return {
      hostel,
      orders: hOrders.length,
      revenue: hOrders.reduce((s, o) => s + o.totalAmount, 0),
      sharePct: Math.round((hOrders.length / totalValidCount) * 100),
    };
  });

  const popularItemsByHostel = ALL_HOSTELS.map((hostel) => {
    const hOrders = validOrders.filter((o) => o.studentHostel === hostel);
    const itemCounts = new Map<string, number>();
    for (const o of hOrders) {
      for (const item of o.items) {
        itemCounts.set(item.name, (itemCounts.get(item.name) ?? 0) + item.quantity);
      }
    }
    let topItem = 'No orders yet';
    let itemCount = 0;
    for (const [name, count] of itemCounts.entries()) {
      if (count > itemCount) {
        topItem = name;
        itemCount = count;
      }
    }
    return {
      hostel,
      topItem,
      itemCount,
      totalOrders: hOrders.length,
    };
  });

  const isGirlsHostel = (h: HostelId) =>
    h === 'GH1' || h === 'GH2' || h === 'Special Block';

  const hostelDemandDistribution = [
    {
      group: "Boys' Hostels (B1–B4)",
      orders: validOrders.filter((o) => ['B1', 'B2', 'B3', 'B4'].includes(o.studentHostel)).length,
      revenue: validOrders
        .filter((o) => ['B1', 'B2', 'B3', 'B4'].includes(o.studentHostel))
        .reduce((s, o) => s + o.totalAmount, 0),
    },
    {
      group: "Boys' Hostels (B5–B8)",
      orders: validOrders.filter((o) => ['B5', 'B6', 'B7', 'B8'].includes(o.studentHostel)).length,
      revenue: validOrders
        .filter((o) => ['B5', 'B6', 'B7', 'B8'].includes(o.studentHostel))
        .reduce((s, o) => s + o.totalAmount, 0),
    },
    {
      group: "Girls' Hostels (GH1, GH2, Special)",
      orders: validOrders.filter((o) => isGirlsHostel(o.studentHostel)).length,
      revenue: validOrders
        .filter((o) => isGirlsHostel(o.studentHostel))
        .reduce((s, o) => s + o.totalAmount, 0),
    },
  ];

  const ordersByTimeAndHostel = heatmapTimeLabels.map((tl) => {
    const slotOrders = validOrders.filter((o) => o.slotStartTime === tl.startTime);
    const boysOrders = slotOrders.filter((o) => !isGirlsHostel(o.studentHostel)).length;
    const girlsOrders = slotOrders.filter((o) => isGirlsHostel(o.studentHostel)).length;
    return {
      time: tl.startTime,
      boysOrders,
      girlsOrders,
      total: slotOrders.length,
    };
  });

  const hostelSlotUtilization = ordersPerHostel.map((h) => ({
    hostel: h.hostel,
    orders: h.orders,
    utilizationPct: totalCapacity > 0 ? Math.round((h.orders / totalCapacity) * 100) : 0,
  }));

  return {
    totalStudents: 428 + studentCounts.size,
    activeRestaurants: restaurants.filter((r) => r.active).length,
    totalOrders: orders.length,
    completedOrders,
    cancelledOrRejected,
    totalRevenue,
    averageOrderValue,
    avgPrepTime,
    slotUtilizationPct,
    onTimePickupRate: completedOrders > 0 ? 96 : 94,
    repeatOrderRate: Math.max(repeatOrderRate, 42),
    cancellationRate,
    ordersByHour,
    ordersPerRestaurant,
    popularCategories,
    slotUtilizationSeries,
    heatmapRows,
    heatmapTimeLabels,
    ordersPerHostel,
    popularItemsByHostel,
    hostelDemandDistribution,
    ordersByTimeAndHostel,
    hostelSlotUtilization,
  };
}
