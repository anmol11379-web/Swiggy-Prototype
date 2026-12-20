export type UserRole = 'student' | 'restaurant' | 'admin';

export type HostelId =
  | 'B1'
  | 'B2'
  | 'B3'
  | 'B4'
  | 'B5'
  | 'B6'
  | 'B7'
  | 'B8'
  | 'GH1'
  | 'GH2'
  | 'Special Block';

export type HostelCategory = 'Boys' | 'Girls';

export interface HostelInfo {
  id: HostelId;
  name: string;
  category: HostelCategory;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  campusId: string;
  hostel?: HostelId;
  restaurantId?: string; // For restaurant role
  rollNumber?: string;
  createdAt: string;
}

export interface PickupPoint {
  id: string;
  name: string;
  shortName: string;
  zone: string;
  walkingMinutes: number;
  instructions: string;
  capacityPerSlot: number;
  hostels?: HostelId[]; // Associated hostels (empty/undefined = all hostels)
  isDemoPlaceholder?: boolean;
}

export interface Campus {
  id: string;
  name: string;
  shortName: string;
  city: string;
  pickupPoints: PickupPoint[];
}

export type VtopDay = 'MON' | 'TUE' | 'WED' | 'THU' | 'FRI' | 'SAT';

export interface VtopPeriod {
  id: string;
  startTime: string;
  endTime: string;
  isLunch?: boolean;
}

export interface VtopCell {
  slotCode: string; // e.g. 'A11', 'C11', 'Lunch'
  course?: string;  // e.g. 'A11-CSE2001-LTP-AB02-204-ALL'
  isLunch?: boolean;
}

export type VtopWeeklyGrid = Record<VtopDay, Record<string, VtopCell>>;

export interface TimetableEntry {
  id: string;
  title: string;
  type: 'lecture' | 'break';
  startTime: string; // HH:mm 24h
  endTime: string;   // HH:mm 24h
  room?: string;
}

export interface MenuItem {
  id: string;
  restaurantId: string;
  name: string;
  description: string;
  price: number; // INR
  image: string;
  preparationTime: number; // minutes
  category: 'Snacks' | 'Rolls & Wraps' | 'South Indian' | 'Meals & Thalis' | 'Beverages' | 'Sandwiches';
  isVeg: boolean;
  available: boolean;
  popular?: boolean;
}

export interface Restaurant {
  id: string;
  name: string;
  tagline: string;
  description: string;
  campusId: string;
  image: string;
  rating: number;
  reviewCount: number;
  avgPrepTime: number; // minutes
  capacityPerSlot: number;
  active: boolean;
  cuisines: string[];
  pickupPointIds: string[];
  isPureVeg?: boolean;
}

export type SlotStatus = 'OPEN' | 'FULL' | 'PAUSED' | 'EXPIRED';

export interface PickupSlot {
  id: string;
  restaurantId: string;
  campusId: string;
  pickupPointId: string;
  label: string;      // e.g. "11:00 AM – 11:15 AM"
  startTime: string;  // "11:00"
  endTime: string;    // "11:15"
  capacity: number;
  bookedCount: number;
  paused: boolean;
}

export type OrderStatus =
  | 'PLACED'
  | 'ACCEPTED'
  | 'PREPARING'
  | 'READY'
  | 'COLLECTED'
  | 'REJECTED'
  | 'CANCELLED';

export type PaymentMethod = 'UPI_SIMULATED' | 'CASH_ON_PICKUP' | 'DEMO_PAY';

export interface OrderItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
  preparationTime: number;
  isVeg: boolean;
  addedBy?: string; // For group orders
}

export interface Order {
  id: string;
  studentId: string;
  studentName: string;
  studentHostel: HostelId;
  campusId: string;
  restaurantId: string;
  restaurantName: string;
  slotId: string;
  slotLabel: string;
  slotStartTime: string;
  slotEndTime: string;
  pickupPointId: string;
  pickupPointName: string;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  platformFee: number;
  taxes: number;
  totalAmount: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: 'DEMO_PAID' | 'PAY_ON_PICKUP' | 'REFUNDED';
  qrToken: string;
  groupId?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
  collectedAt?: string;
}

export interface GroupMember {
  id: string;
  name: string;
  isHost?: boolean;
}

export interface GroupOrder {
  id: string;
  inviteCode: string;
  name: string;
  createdBy: string;
  hostel?: HostelId;
  campusId: string;
  restaurantId: string;
  slotId: string;
  pickupPointId: string;
  members: GroupMember[];
  items: OrderItem[];
  status: 'OPEN' | 'CONFIRMED';
  orderId?: string;
  createdAt: string;
}

export interface CartItem {
  menuItem: MenuItem;
  quantity: number;
}

export interface SmartMatchRecommendation {
  item: MenuItem;
  restaurant: Restaurant;
  slot: PickupSlot;
  score: number;
  reason: string;
  fitsBreak: boolean;
}

export interface BatchGroup {
  key: string;
  slotId: string;
  slotLabel: string;
  slotStartTime: string;
  pickupPointId: string;
  pickupPointName: string;
  orders: Order[];
  totalItems: number;
}
