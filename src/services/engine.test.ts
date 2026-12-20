import { describe, expect, it } from 'vitest';
import {
  computeAnalytics,
  computeSmartBreakMatches,
  createOrderWithCapacityCheck,
  getPickupPointsForHostel,
  LectureGapError,
  transitionOrderStatus,
  verifyPickupQR,
} from './engine';
import { SEED_CAMPUSES, SEED_MENU_ITEMS, SEED_ORDERS, SEED_RESTAURANTS, SEED_SLOTS } from '../data/seed';
import type { PickupSlot } from '../types';

describe('LectureGap Core Engine', () => {
  const restaurant = SEED_RESTAURANTS[0]; // Campus Cafe
  const openSlot: PickupSlot = {
    ...SEED_SLOTS[0],
    capacity: 2,
    bookedCount: 0,
    paused: false,
  };
  const sampleItem = {
    menuItemId: 'item-cc-1',
    name: 'Veg Sandwich',
    price: 60,
    quantity: 1,
    preparationTime: 5,
    isVeg: true,
  };

  it('prevents overbooking when slot capacity is exceeded', () => {
    const fullSlot: PickupSlot = { ...openSlot, capacity: 10, bookedCount: 10 };
    expect(() =>
      createOrderWithCapacityCheck({
        studentId: 'stu-test',
        studentName: 'Test Student',
        studentHostel: 'B3',
      campusId: 'campus-vitb',
        restaurant,
        slot: fullSlot,
        pickupPointName: 'LHC Foyer',
        items: [sampleItem],
        paymentMethod: 'UPI_SIMULATED',
        existingOrders: [],
      })
    ).toThrowError(LectureGapError);
  });

  it('allows multiple students to book the same slot until capacity is reached, then blocks', () => {
    const res1 = createOrderWithCapacityCheck({
      studentId: 'stu-a',
      studentName: 'Student A',
      studentHostel: 'B3',
      campusId: 'campus-vitb',
      restaurant,
      slot: openSlot,
      pickupPointName: 'LHC Foyer',
      items: [sampleItem],
      paymentMethod: 'UPI_SIMULATED',
      existingOrders: [],
    });
    expect(res1.updatedSlot.bookedCount).toBe(1);

    const res2 = createOrderWithCapacityCheck({
      studentId: 'stu-b',
      studentName: 'Student B',
      studentHostel: 'B3',
      campusId: 'campus-vitb',
      restaurant,
      slot: res1.updatedSlot,
      pickupPointName: 'LHC Foyer',
      items: [sampleItem],
      paymentMethod: 'DEMO_PAY',
      existingOrders: [res1.order],
    });
    expect(res2.updatedSlot.bookedCount).toBe(2);

    expect(() =>
      createOrderWithCapacityCheck({
        studentId: 'stu-c',
        studentName: 'Student C',
        studentHostel: 'B3',
      campusId: 'campus-vitb',
        restaurant,
        slot: res2.updatedSlot,
        pickupPointName: 'LHC Foyer',
        items: [sampleItem],
        paymentMethod: 'CASH_ON_PICKUP',
        existingOrders: [res1.order, res2.order],
      })
    ).toThrowError(/only has 0 spot/);
  });

  it('blocks duplicate identical active orders in the same slot', () => {
    const res1 = createOrderWithCapacityCheck({
      studentId: 'stu-a',
      studentName: 'Student A',
      studentHostel: 'B3',
      campusId: 'campus-vitb',
      restaurant,
      slot: openSlot,
      pickupPointName: 'LHC Foyer',
      items: [sampleItem],
      paymentMethod: 'UPI_SIMULATED',
      existingOrders: [],
    });

    expect(() =>
      createOrderWithCapacityCheck({
        studentId: 'stu-a',
        studentName: 'Student A',
        studentHostel: 'B3',
      campusId: 'campus-vitb',
        restaurant,
        slot: res1.updatedSlot,
        pickupPointName: 'LHC Foyer',
        items: [sampleItem],
        paymentMethod: 'UPI_SIMULATED',
        existingOrders: [res1.order],
      })
    ).toThrowError(/already have an active identical order/);
  });

  it('blocks invalid order status transitions', () => {
    const res1 = createOrderWithCapacityCheck({
      studentId: 'stu-a',
      studentName: 'Student A',
      studentHostel: 'B3',
      campusId: 'campus-vitb',
      restaurant,
      slot: openSlot,
      pickupPointName: 'LHC Foyer',
      items: [sampleItem],
      paymentMethod: 'UPI_SIMULATED',
      existingOrders: [],
    });

    // Cannot jump directly from PLACED to READY
    expect(() =>
      transitionOrderStatus([res1.order], [res1.updatedSlot], res1.order.id, 'READY')
    ).toThrowError(/Cannot transition/);
  });

  it('releases slot capacity on restaurant rejection and student cancellation', () => {
    const res1 = createOrderWithCapacityCheck({
      studentId: 'stu-a',
      studentName: 'Student A',
      studentHostel: 'B3',
      campusId: 'campus-vitb',
      restaurant,
      slot: openSlot,
      pickupPointName: 'LHC Foyer',
      items: [sampleItem],
      paymentMethod: 'UPI_SIMULATED',
      existingOrders: [],
    });
    expect(res1.updatedSlot.bookedCount).toBe(1);

    const rejected = transitionOrderStatus(
      [res1.order],
      [res1.updatedSlot],
      res1.order.id,
      'REJECTED',
      'Kitchen busy'
    );
    expect(rejected.updatedOrder.status).toBe('REJECTED');
    expect(rejected.slots[0].bookedCount).toBe(0);

    // Cancellation also releases slot
    const res2 = createOrderWithCapacityCheck({
      studentId: 'stu-b',
      studentName: 'Student B',
      studentHostel: 'B3',
      campusId: 'campus-vitb',
      restaurant,
      slot: openSlot,
      pickupPointName: 'LHC Foyer',
      items: [sampleItem],
      paymentMethod: 'UPI_SIMULATED',
      existingOrders: [],
    });
    const cancelled = transitionOrderStatus(
      [res2.order],
      [res2.updatedSlot],
      res2.order.id,
      'CANCELLED'
    );
    expect(cancelled.updatedOrder.status).toBe('CANCELLED');
    expect(cancelled.slots[0].bookedCount).toBe(0);
  });

  it('verifies QR pickup only when READY and blocks duplicate collection', () => {
    const readyOrder = SEED_ORDERS.find((o) => o.status === 'READY')!;
    const verified = verifyPickupQR(SEED_ORDERS, SEED_SLOTS, readyOrder.qrToken);
    expect(verified.collectedOrder.status).toBe('COLLECTED');

    // Second scan must fail
    expect(() =>
      verifyPickupQR(verified.orders, verified.slots, readyOrder.qrToken)
    ).toThrowError(/already collected/);
  });

  it('recommends fast-prep items for 15-minute breaks via Smart Break Match', () => {
    const matches = computeSmartBreakMatches(
      SEED_MENU_ITEMS,
      SEED_RESTAURANTS,
      SEED_SLOTS,
      15,
      'pp-demo-academic'
    );
    expect(matches.length).toBeGreaterThan(0);
    expect(matches[0].fitsBreak).toBe(true);
    expect(matches[0].item.preparationTime).toBeLessThanOrEqual(15);
    expect(matches[0].reason).toContain('15-minute break');
  });

  it('filters pickup points by VIT Bhopal hostel and computes hostel-wise analytics', () => {
    const vitb = SEED_CAMPUSES[0];
    const boysPoints = getPickupPointsForHostel(vitb, 'B3');
    const girlsPoints = getPickupPointsForHostel(vitb, 'GH1');

    expect(boysPoints.some((p) => p.id === 'pp-demo-boys')).toBe(true);
    expect(boysPoints.some((p) => p.id === 'pp-demo-girls')).toBe(false);
    expect(girlsPoints.some((p) => p.id === 'pp-demo-girls')).toBe(true);
    expect(girlsPoints.some((p) => p.id === 'pp-demo-boys')).toBe(false);

    const analytics = computeAnalytics(SEED_ORDERS, SEED_SLOTS, SEED_RESTAURANTS, SEED_MENU_ITEMS);
    expect(analytics.ordersPerHostel.length).toBe(11);
    const b3 = analytics.ordersPerHostel.find((h) => h.hostel === 'B3');
    const gh1 = analytics.ordersPerHostel.find((h) => h.hostel === 'GH1');
    const special = analytics.ordersPerHostel.find((h) => h.hostel === 'Special Block');
    expect(b3?.orders).toBeGreaterThanOrEqual(1);
    expect(gh1?.orders).toBeGreaterThanOrEqual(1);
    expect(special?.orders).toBeGreaterThanOrEqual(1);
  });
});
