import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type {
  Campus,
  CartItem,
  GroupOrder,
  HostelId,
  MenuItem,
  Order,
  OrderStatus,
  PaymentMethod,
  PickupPoint,
  PickupSlot,
  Restaurant,
  TimetableEntry,
  User,
  UserRole,
  VtopDay,
  VtopWeeklyGrid,
} from '../types';
import {
  DEMO_USERS,
  SEED_CAMPUSES,
  SEED_GROUPS,
  SEED_MENU_ITEMS,
  SEED_ORDERS,
  SEED_RESTAURANTS,
  SEED_SLOTS,
  SEED_TIMETABLE,
  SEED_VTOP_GRID,
  VTOP_BASE_TEMPLATE,
} from '../data/seed';
import {
  createOrderWithCapacityCheck,
  getPickupPointsForHostel,
  LectureGapError,
  transitionOrderStatus,
  verifyPickupQR,
} from '../services/engine';

const STORAGE_KEY = 'swiggy_lecturegap_vitb_v1';
const CHANNEL_NAME = 'swiggy_lecturegap_sync';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

interface PersistedState {
  currentRole: UserRole;
  activeRestaurantId: string;
  selectedCampusId: string;
  preferredPickupPointId: string;
  studentHostel: HostelId | null;
  hasCompletedOnboarding: boolean;
  demoBreakMinutes: number;
  campuses: Campus[];
  restaurants: Restaurant[];
  menuItems: MenuItem[];
  slots: PickupSlot[];
  orders: Order[];
  timetable: TimetableEntry[];
  vtopGrid: VtopWeeklyGrid;
  groups: GroupOrder[];
  cart: CartItem[];
  selectedSlotId: string | null;
}

function getInitialPersistedState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as PersistedState;
    }
  } catch {
    // fallback to seed
  }
  return {
    currentRole: 'student',
    activeRestaurantId: 'rest-campus-cafe',
    selectedCampusId: 'campus-vitb',
    preferredPickupPointId: 'pp-demo-academic',
    studentHostel: null,
    hasCompletedOnboarding: false,
    demoBreakMinutes: 15,
    campuses: SEED_CAMPUSES,
    restaurants: SEED_RESTAURANTS,
    menuItems: SEED_MENU_ITEMS,
    slots: SEED_SLOTS,
    orders: SEED_ORDERS,
    timetable: SEED_TIMETABLE,
    vtopGrid: VTOP_BASE_TEMPLATE,
    groups: SEED_GROUPS,
    cart: [],
    selectedSlotId: 'slot-cc-1100',
  };
}

interface LectureGapContextValue extends PersistedState {
  currentUser: User;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (type: ToastMessage['type'], title: string, description?: string) => void;
  switchRole: (role: UserRole) => void;
  setActiveRestaurantId: (id: string) => void;
  setSelectedCampusId: (id: string) => void;
  setPreferredPickupPointId: (id: string) => void;
  setStudentHostel: (hostel: HostelId) => void;
  setDemoBreakMinutes: (mins: number) => void;
  setSelectedSlotId: (id: string | null) => void;
  addToCart: (item: MenuItem) => void;
  updateCartQuantity: (menuItemId: string, delta: number) => void;
  clearCart: () => void;
  placeOrder: (slotId: string, paymentMethod: PaymentMethod, pickupPointIdOverride?: string) => Order | null;
  updateOrderStatus: (orderId: string, nextStatus: OrderStatus, reason?: string) => boolean;
  verifyQRPickup: (codeOrOrderId: string, restaurantId?: string) => Order | null;
  updateSlotConfig: (slotId: string, updates: Partial<Pick<PickupSlot, 'capacity' | 'paused'>>) => void;
  updateRestaurantPrepTime: (restaurantId: string, avgPrepTime: number) => void;
  toggleRestaurantActive: (restaurantId: string) => void;
  addRestaurant: (restaurant: Omit<Restaurant, 'id' | 'rating' | 'reviewCount'>) => void;
  addPickupPoint: (campusId: string, name: string, zone: string, walkingMinutes: number, instructions: string, hostels?: HostelId[]) => void;
  updatePickupPoint: (campusId: string, pickupPointId: string, updates: Partial<Pick<PickupPoint, 'name' | 'shortName' | 'zone' | 'instructions' | 'hostels'>>) => void;
  addTimetableEntry: (entry: Omit<TimetableEntry, 'id'>) => void;
  removeTimetableEntry: (id: string) => void;
  toggleVtopSlot: (day: VtopDay, periodId: string, courseCode?: string) => void;
  setVtopCellCourse: (day: VtopDay, periodId: string, course?: string) => void;
  loadVtopPreset: (preset: 'blank' | 'sample') => void;
  createGroupOrder: (name: string, restaurantId: string, slotId: string) => GroupOrder;
  addItemToGroup: (groupId: string, menuItem: MenuItem, memberName: string) => void;
  confirmGroupOrder: (groupId: string, paymentMethod: PaymentMethod) => Order | null;
  resetDemoData: () => void;
}

const LectureGapContext = createContext<LectureGapContextValue | undefined>(undefined);

export const LectureGapProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedState>(getInitialPersistedState);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, title, description }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const persistAndBroadcast = useCallback((next: PersistedState) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      if (typeof BroadcastChannel !== 'undefined') {
        const ch = new BroadcastChannel(CHANNEL_NAME);
        ch.postMessage({ type: 'STATE_SYNC', payload: next });
        ch.close();
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const updateState = useCallback(
    (updater: (prev: PersistedState) => PersistedState) => {
      setState((prev) => {
        const next = updater(prev);
        persistAndBroadcast(next);
        return next;
      });
    },
    [persistAndBroadcast]
  );

  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(CHANNEL_NAME);
    ch.onmessage = (event) => {
      if (event.data?.type === 'STATE_SYNC' && event.data.payload) {
        setState(event.data.payload as PersistedState);
      }
    };
    return () => ch.close();
  }, []);

  const currentUser: User = {
    ...DEMO_USERS[state.currentRole],
    campusId: state.selectedCampusId,
    hostel: state.studentHostel ?? DEMO_USERS.student.hostel,
    restaurantId: state.currentRole === 'restaurant' ? state.activeRestaurantId : undefined,
  };

  const switchRole = (role: UserRole) => {
    updateState((prev) => ({ ...prev, currentRole: role }));
    notify('info', `Switched to ${role.charAt(0).toUpperCase() + role.slice(1)} Mode`);
  };

  const setActiveRestaurantId = (id: string) =>
    updateState((prev) => ({ ...prev, activeRestaurantId: id }));

  const setSelectedCampusId = (id: string) =>
    updateState((prev) => {
      const campus = prev.campuses.find((c) => c.id === id);
      return {
        ...prev,
        selectedCampusId: id,
        preferredPickupPointId: campus?.pickupPoints[0]?.id ?? prev.preferredPickupPointId,
      };
    });

  const setPreferredPickupPointId = (id: string) =>
    updateState((prev) => ({ ...prev, preferredPickupPointId: id }));

  const setStudentHostel = (hostel: HostelId) => {
    updateState((prev) => {
      const campus = prev.campuses.find((c) => c.id === prev.selectedCampusId) ?? prev.campuses[0];
      const validPoints = getPickupPointsForHostel(campus, hostel);
      const currentValid = validPoints.some((p) => p.id === prev.preferredPickupPointId);
      return {
        ...prev,
        studentHostel: hostel,
        hasCompletedOnboarding: true,
        preferredPickupPointId: currentValid
          ? prev.preferredPickupPointId
          : validPoints[0]?.id ?? prev.preferredPickupPointId,
      };
    });
    notify('success', `Hostel set to ${hostel}`, 'Your VIT Bhopal hostel profile & pickup points are updated.');
  };

  const setDemoBreakMinutes = (mins: number) =>
    updateState((prev) => ({ ...prev, demoBreakMinutes: mins }));

  const setSelectedSlotId = (id: string | null) =>
    updateState((prev) => ({ ...prev, selectedSlotId: id }));

  const addToCart = (item: MenuItem) => {
    updateState((prev) => {
      const diffRestaurant =
        prev.cart.length > 0 && prev.cart[0].menuItem.restaurantId !== item.restaurantId;

      if (diffRestaurant) {
        notify(
          'info',
          'Cart replaced with new outlet',
          'Scheduled pickup orders are placed per restaurant for single-bag readiness.'
        );
        return {
          ...prev,
          cart: [{ menuItem: item, quantity: 1 }],
        };
      }

      const existing = prev.cart.find((c) => c.menuItem.id === item.id);
      if (existing) {
        return {
          ...prev,
          cart: prev.cart.map((c) =>
            c.menuItem.id === item.id ? { ...c, quantity: c.quantity + 1 } : c
          ),
        };
      }
      return { ...prev, cart: [...prev.cart, { menuItem: item, quantity: 1 }] };
    });
    notify('success', `Added ${item.name}`, 'Ready in your break cart');
  };

  const updateCartQuantity = (menuItemId: string, delta: number) => {
    updateState((prev) => ({
      ...prev,
      cart: prev.cart
        .map((c) =>
          c.menuItem.id === menuItemId ? { ...c, quantity: c.quantity + delta } : c
        )
        .filter((c) => c.quantity > 0),
    }));
  };

  const clearCart = () => updateState((prev) => ({ ...prev, cart: [] }));

  const placeOrder = (
    slotId: string,
    paymentMethod: PaymentMethod,
    pickupPointIdOverride?: string
  ): Order | null => {
    if (state.cart.length === 0) {
      notify('error', 'Cart is empty', 'Add items before confirming your break order.');
      return null;
    }

    const restaurantId = state.cart[0].menuItem.restaurantId;
    const restaurant = state.restaurants.find((r) => r.id === restaurantId);
    const slot = state.slots.find((s) => s.id === slotId);
    const campus = state.campuses.find((c) => c.id === state.selectedCampusId);

    if (!restaurant || !slot || !campus) {
      notify('error', 'Invalid selection', 'Please re-select a restaurant and pickup slot.');
      return null;
    }

    const resolvedPPId = pickupPointIdOverride ?? slot.pickupPointId;
    const pickupPoint =
      campus.pickupPoints.find((p) => p.id === resolvedPPId) ?? campus.pickupPoints[0];

    try {
      const { order, updatedSlot } = createOrderWithCapacityCheck({
        studentId: currentUser.id,
        studentName: currentUser.name,
        studentHostel: state.studentHostel ?? 'B1',
        campusId: campus.id,
        restaurant,
        slot,
        pickupPointName: pickupPoint?.name ?? 'Campus Pickup Point',
        items: state.cart.map((c) => ({
          menuItemId: c.menuItem.id,
          name: c.menuItem.name,
          price: c.menuItem.price,
          quantity: c.quantity,
          preparationTime: c.menuItem.preparationTime,
          isVeg: c.menuItem.isVeg,
        })),
        paymentMethod,
        existingOrders: state.orders,
      });

      updateState((prev) => ({
        ...prev,
        orders: [order, ...prev.orders],
        slots: prev.slots.map((s) => (s.id === updatedSlot.id ? updatedSlot : s)),
        cart: [],
      }));

      notify(
        'success',
        `Order ${order.id} Confirmed!`,
        `Pickup at ${order.slotLabel} • ${order.pickupPointName}`
      );
      return order;
    } catch (err) {
      if (err instanceof LectureGapError) {
        notify('error', 'Unable to place order', err.message);
      } else {
        notify('error', 'Unexpected error', 'Could not place order.');
      }
      return null;
    }
  };

  const updateOrderStatus = (
    orderId: string,
    nextStatus: OrderStatus,
    reason?: string
  ): boolean => {
    try {
      const result = transitionOrderStatus(state.orders, state.slots, orderId, nextStatus, reason);
      updateState((prev) => ({
        ...prev,
        orders: result.orders,
        slots: result.slots,
      }));
      notify('success', `Order ${orderId} → ${nextStatus}`);
      return true;
    } catch (err) {
      if (err instanceof LectureGapError) {
        notify('error', 'Invalid Transition', err.message);
      }
      return false;
    }
  };

  const verifyQRPickup = (codeOrOrderId: string, restaurantId?: string): Order | null => {
    try {
      const res = verifyPickupQR(state.orders, state.slots, codeOrOrderId, restaurantId);
      updateState((prev) => ({
        ...prev,
        orders: res.orders,
        slots: res.slots,
      }));
      notify(
        'success',
        `Pickup Verified: ${res.collectedOrder.id}`,
        `${res.collectedOrder.studentName} collected their order.`
      );
      return res.collectedOrder;
    } catch (err) {
      if (err instanceof LectureGapError) {
        notify('error', 'Verification Failed', err.message);
      }
      return null;
    }
  };

  const updateSlotConfig = (
    slotId: string,
    updates: Partial<Pick<PickupSlot, 'capacity' | 'paused'>>
  ) => {
    updateState((prev) => ({
      ...prev,
      slots: prev.slots.map((s) => (s.id === slotId ? { ...s, ...updates } : s)),
    }));
    notify('info', 'Slot configuration updated');
  };

  const updateRestaurantPrepTime = (restaurantId: string, avgPrepTime: number) => {
    updateState((prev) => ({
      ...prev,
      restaurants: prev.restaurants.map((r) =>
        r.id === restaurantId ? { ...r, avgPrepTime } : r
      ),
    }));
    notify('info', `Prep estimate updated to ${avgPrepTime} mins`);
  };

  const toggleRestaurantActive = (restaurantId: string) => {
    updateState((prev) => ({
      ...prev,
      restaurants: prev.restaurants.map((r) =>
        r.id === restaurantId ? { ...r, active: !r.active } : r
      ),
    }));
    notify('info', 'Restaurant status updated');
  };

  const addRestaurant = (
    restaurant: Omit<Restaurant, 'id' | 'rating' | 'reviewCount'>
  ) => {
    const newRest: Restaurant = {
      ...restaurant,
      id: `rest-${Date.now()}`,
      rating: 4.5,
      reviewCount: 1,
    };
    updateState((prev) => ({
      ...prev,
      restaurants: [...prev.restaurants, newRest],
    }));
    notify('success', `Added ${newRest.name} to campus`);
  };

  const addPickupPoint = (
    campusId: string,
    name: string,
    zone: string,
    walkingMinutes: number,
    instructions: string,
    hostels?: HostelId[]
  ) => {
    updateState((prev) => ({
      ...prev,
      campuses: prev.campuses.map((c) =>
        c.id === campusId
          ? {
              ...c,
              pickupPoints: [
                ...c.pickupPoints,
                {
                  id: `pp-${Date.now()}`,
                  name,
                  shortName: name.split(' ').slice(0, 2).join(' '),
                  zone,
                  walkingMinutes,
                  instructions,
                  capacityPerSlot: 20,
                  hostels,
                  isDemoPlaceholder: true,
                },
              ],
            }
          : c
      ),
    }));
    notify('success', `Added pickup point: ${name}`);
  };

  const updatePickupPoint = (
    campusId: string,
    pickupPointId: string,
    updates: Partial<Pick<PickupPoint, 'name' | 'shortName' | 'zone' | 'instructions' | 'hostels'>>
  ) => {
    updateState((prev) => ({
      ...prev,
      campuses: prev.campuses.map((c) =>
        c.id === campusId
          ? {
              ...c,
              pickupPoints: c.pickupPoints.map((pp) =>
                pp.id === pickupPointId ? { ...pp, ...updates } : pp
              ),
            }
          : c
      ),
    }));
    notify('success', 'Pickup point updated');
  };

  const addTimetableEntry = (entry: Omit<TimetableEntry, 'id'>) => {
    updateState((prev) => ({
      ...prev,
      timetable: [...prev.timetable, { ...entry, id: `tt-${Date.now()}` }].sort((a, b) =>
        a.startTime.localeCompare(b.startTime)
      ),
    }));
    notify('success', `Added ${entry.title} to timetable`);
  };

  const removeTimetableEntry = (id: string) => {
    updateState((prev) => ({
      ...prev,
      timetable: prev.timetable.filter((t) => t.id !== id),
    }));
  };

  const setVtopCellCourse = (day: VtopDay, periodId: string, course?: string) => {
    updateState((prev) => {
      const grid = prev.vtopGrid ?? VTOP_BASE_TEMPLATE;
      const cell = grid[day]?.[periodId];
      if (!cell || cell.isLunch) return prev;
      return {
        ...prev,
        vtopGrid: {
          ...grid,
          [day]: {
            ...grid[day],
            [periodId]: {
              ...cell,
              course: course?.trim() ? course.trim() : undefined,
            },
          },
        },
      };
    });
  };

  const loadVtopPreset = (preset: 'blank' | 'sample') => {
    updateState((prev) => ({
      ...prev,
      vtopGrid: preset === 'blank' ? VTOP_BASE_TEMPLATE : SEED_VTOP_GRID,
    }));
    notify(
      'info',
      preset === 'blank' ? 'Reset to Blank Timetable Format' : 'Loaded Sample Timetable'
    );
  };

  const toggleVtopSlot = (day: VtopDay, periodId: string, courseCode?: string) => {
    updateState((prev) => {
      const grid = prev.vtopGrid ?? SEED_VTOP_GRID;
      const cell = grid[day]?.[periodId];
      if (!cell || cell.isLunch) return prev;
      const nextCourse = cell.course
        ? undefined
        : courseCode?.trim() || `${cell.slotCode}-ELECTIVE-AB02`;
      return {
        ...prev,
        vtopGrid: {
          ...grid,
          [day]: {
            ...grid[day],
            [periodId]: {
              ...cell,
              course: nextCourse,
            },
          },
        },
      };
    });
  };

  const createGroupOrder = (name: string, restaurantId: string, slotId: string): GroupOrder => {
    const slot = state.slots.find((s) => s.id === slotId);
    const code = `BREAK-${Math.floor(100 + Math.random() * 899)}`;
    const newGroup: GroupOrder = {
      id: `grp-${Date.now()}`,
      inviteCode: code,
      name,
      createdBy: currentUser.name,
      campusId: state.selectedCampusId,
      restaurantId,
      slotId,
      pickupPointId: slot?.pickupPointId ?? state.preferredPickupPointId,
      members: [{ id: currentUser.id, name: currentUser.name, isHost: true }],
      items: [],
      status: 'OPEN',
      createdAt: new Date().toISOString(),
    };
    updateState((prev) => ({ ...prev, groups: [newGroup, ...prev.groups] }));
    notify('success', `Group Order Created (${code})`, 'Share the code with classmates');
    return newGroup;
  };

  const addItemToGroup = (groupId: string, menuItem: MenuItem, memberName: string) => {
    updateState((prev) => ({
      ...prev,
      groups: prev.groups.map((g) => {
        if (g.id !== groupId || g.status !== 'OPEN') return g;
        const hasMember = g.members.some((m) => m.name === memberName);
        const members = hasMember
          ? g.members
          : [...g.members, { id: `mem-${Date.now()}`, name: memberName }];
        const existingIdx = g.items.findIndex(
          (i) => i.menuItemId === menuItem.id && i.addedBy === memberName
        );
        const items =
          existingIdx >= 0
            ? g.items.map((i, idx) =>
                idx === existingIdx ? { ...i, quantity: i.quantity + 1 } : i
              )
            : [
                ...g.items,
                {
                  menuItemId: menuItem.id,
                  name: menuItem.name,
                  price: menuItem.price,
                  quantity: 1,
                  preparationTime: menuItem.preparationTime,
                  isVeg: menuItem.isVeg,
                  addedBy: memberName,
                },
              ];
        return { ...g, members, items };
      }),
    }));
    notify('success', `${memberName} added ${menuItem.name}`);
  };

  const confirmGroupOrder = (groupId: string, paymentMethod: PaymentMethod): Order | null => {
    const group = state.groups.find((g) => g.id === groupId);
    if (!group || group.items.length === 0) {
      notify('error', 'Group cart is empty');
      return null;
    }
    const restaurant = state.restaurants.find((r) => r.id === group.restaurantId);
    const slot = state.slots.find((s) => s.id === group.slotId);
    const campus = state.campuses.find((c) => c.id === group.campusId);
    if (!restaurant || !slot || !campus) return null;

    const pickupPoint =
      campus.pickupPoints.find((p) => p.id === slot.pickupPointId) ?? campus.pickupPoints[0];

    try {
      const { order, updatedSlot } = createOrderWithCapacityCheck({
        studentId: currentUser.id,
        studentName: `${group.name} (${group.members.length} students)`,
        studentHostel: state.studentHostel ?? group.hostel ?? 'B1',
        campusId: campus.id,
        restaurant,
        slot,
        pickupPointName: pickupPoint?.name ?? 'Campus Pickup Point',
        items: group.items,
        paymentMethod,
        groupId: group.id,
        existingOrders: state.orders,
        slotUnitsRequired: 1,
      });

      updateState((prev) => ({
        ...prev,
        orders: [order, ...prev.orders],
        slots: prev.slots.map((s) => (s.id === updatedSlot.id ? updatedSlot : s)),
        groups: prev.groups.map((g) =>
          g.id === group.id ? { ...g, status: 'CONFIRMED', orderId: order.id } : g
        ),
      }));

      notify('success', `Group Order ${order.id} Confirmed!`, `Batched for ${order.slotLabel}`);
      return order;
    } catch (err) {
      if (err instanceof LectureGapError) {
        notify('error', 'Group Order Failed', err.message);
      }
      return null;
    }
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    const fresh = getInitialPersistedState();
    setState(fresh);
    persistAndBroadcast(fresh);
    notify('info', 'Data reset', 'All slots, orders, and menus restored to initial state.');
  };

  return (
    <LectureGapContext.Provider
      value={{
        ...state,
        currentUser,
        toasts,
        dismissToast,
        notify,
        switchRole,
        setActiveRestaurantId,
        setSelectedCampusId,
        setPreferredPickupPointId,
        setStudentHostel,
        setDemoBreakMinutes,
        setSelectedSlotId,
        addToCart,
        updateCartQuantity,
        clearCart,
        placeOrder,
        updateOrderStatus,
        verifyQRPickup,
        updateSlotConfig,
        updateRestaurantPrepTime,
        toggleRestaurantActive,
        addRestaurant,
        addPickupPoint,
        updatePickupPoint,
        addTimetableEntry,
        removeTimetableEntry,
        toggleVtopSlot,
        setVtopCellCourse,
        loadVtopPreset,
        createGroupOrder,
        addItemToGroup,
        confirmGroupOrder,
        resetDemoData,
      }}
    >
      {children}
    </LectureGapContext.Provider>
  );
};

export function useLectureGap() {
  const ctx = useContext(LectureGapContext);
  if (!ctx) {
    throw new Error('useLectureGap must be used within LectureGapProvider');
  }
  return ctx;
}
