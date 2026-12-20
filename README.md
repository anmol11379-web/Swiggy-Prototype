# Swiggy LectureGap
### Beat the Bell. Not Your Break.

**Swiggy LectureGap** is a campus-focused food pre-ordering and scheduled pickup platform built for **Swiggy Food for Thought 2.0**.

> **Core Thesis:** A student knows when their next break is. LectureGap knows when their food should be ready.

---

## Key Features Implemented

### 1. Student Application (`/student`)
- **Home Dashboard**: Live next-break countdown, campus & pickup point bar, **Best Fit for Your Break** (LectureGap Smart Match), **Made for Your Campus** outlets, live break slots, and offers.
- **Campus & Timetable Setup**: Switch campuses, pick preferred pickup zones, and customize lecture/break schedules.
- **Restaurant Discovery & Interactive Menus**: Filter by cuisine, Pure Veg, prep time, and search; live slot capacity badges.
- **Smart Break Checkout**: Slot capacity validation, overbooking prevention, simulated payment methods (`UPI Simulated`, `Cash on Pickup`, `Demo Pay`).
- **Break Together (Group Ordering)**: Create or join a squad order with an invite code (`BREAK-482`), simulate classmates adding items, and book a shared pickup slot.
- **Live Order Tracking & QR Pickup**: 5-step real-time timeline (`PLACED -> ACCEPTED -> PREPARING -> READY -> COLLECTED`) and unique QR code when `READY`.

### 2. Restaurant Partner Dashboard (`/restaurant`)
- **Live Order Queue**: Accept, Reject, Mark Preparing, Mark Ready, and Verify Collection.
- **Campus Batch Preparation**: Orders grouped by `(Pickup Slot × Pickup Point)` for organized kitchen batching.
- **Slot & Capacity Control**: Adjust slot capacity limits, pause/resume slots, and update kitchen prep estimates.
- **QR / Order ID Verification**: Enforces `READY` status and blocks duplicate pickups.

### 3. Admin & Campus Operations Dashboard (`/admin`)
- **Live Campus Demand Heatmap**: Real-time utilization matrix of **Campus Outlets × Pickup Time Slots**.
- **Business Intelligence (Recharts)**: Orders by hour, orders per restaurant, slot utilization %, popular categories — all computed dynamically from live application state.
- **Operations Management**: Activate/deactivate outlets, onboard new outlets, and add campus pickup points.

---

## Architecture

- `src/types/index.ts` — Domain models (`User`, `Campus`, `Restaurant`, `MenuItem`, `PickupSlot`, `Order`, `GroupOrder`).
- `src/data/seed.ts` — Realistic Indian campus seed data (IIT Bombay, BITS Pilani, Campus Cafe, The Sandwich Lab, South Spice, Quick Bites, The Thali House).
- `src/services/engine.ts` — Deterministic business logic: slot capacity reservation, state machine transitions, QR pickup verification, Smart Break Match scoring, batch grouping, and analytics/heatmap aggregation.
- `src/store/LectureGapContext.tsx` — Persistent `localStorage` + `BroadcastChannel` cross-tab real-time state synchronization.

---

## Local Setup & Commands

```bash
npm install
npm run dev
```

### Run Automated Tests
```bash
npx vitest run
```

### Production Build
```bash
npm run build
```

---

## Judge Demo Walkthrough
1. Start in **Student** mode (`/student`). Browse **Campus Cafe** or click **+ Add** on a Smart Match item.
2. Go to **Cart / Checkout**, pick an open break slot (e.g. `11:00 AM – 11:15 AM`), and click **Confirm Break Order**.
3. Switch to **Partner** in the top bar (`/restaurant`), find your new order, and click **Accept → Mark as Preparing → Mark as Ready**.
4. Switch back to **Student** → **Orders** to see the live status and generated **Pickup QR Code**.
5. Switch to **Partner**, enter the Order ID in the **QR Verification** bar, and click **Verify Collection**.
6. Switch to **Admin** (`/admin`) to see updated order counts, revenue, charts, and the **Live Campus Demand Heatmap**.
