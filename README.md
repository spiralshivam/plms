# Parking Lot Management System — Implementation Plan

A full-featured, browser-based parking lot management system for malls/airports with a stunning, modern UI. Built as a single-page web application using **HTML + CSS + Vanilla JavaScript** with `localStorage` for persistence (no backend needed).

---

## User Review Required

> [!IMPORTANT]
> **No backend/database** — all data lives in the browser's `localStorage`. This is ideal for a class project demo. If you need a real server or database (e.g., Node + MySQL), let me know and I'll adjust the plan.

> [!IMPORTANT]
> **Vehicle types** — I'll support **Bike, Car, SUV, and EV**. Each type has a different hourly rate and dedicated slots. Let me know if you want to add/remove types.

> [!IMPORTANT]
> **Pricing model** — I'll use a simple hourly-rate model with a per-type rate card. Let me know if you want a flat-rate, slab-based, or tiered pricing model instead.

## Open Questions

1. **Slot counts** — How many slots per type should the default configuration have? I'll default to: Bike: 50, Car: 100, SUV: 30, EV: 20 (all configurable from the admin panel).
2. **Rates** — Default hourly rates: Bike ₹20, Car ₹40, SUV ₹60, EV ₹50 (+ ₹30/hr charging fee). Sound good?
3. **VIP pricing** — Should VIP parking be a flat premium (e.g., 2× regular rate) or a separate fixed price?
4. **Any branding** — Do you want a specific mall/airport name, or should I use a generic "ParkEase" or similar brand?

---

## Feature Breakdown

### Core Parking Flow
| Step | Description |
|------|-------------|
| **Entry Gate** | Vehicle arrives → select type → system finds nearest free slot → generates ticket with QR-style ID, slot number, entry timestamp |
| **Slot Allocation** | Nearest-free-slot algorithm (lowest numbered available slot) per vehicle type zone |
| **Exit Gate** | Scan/enter ticket ID → system calculates duration → generates itemized bill → process payment → free the slot |
| **Ticket** | Unique ID, vehicle type, slot number, entry time, vehicle number plate (optional) |

### Extra Features
| Feature | Description |
|---------|-------------|
| **VIP / Reserved Parking** | Dedicated premium slots; higher rate; priority allocation |
| **EV Charging Slots** | Dedicated EV zone with charging fee; shows charging status |
| **Lost Ticket Handling** | Flat penalty fee + maximum duration charge; requires vehicle number verification |
| **Admin Dashboard** | Real-time occupancy heatmap, revenue stats, entry/exit history, downloadable reports |
| **Multi-floor Visualization** | Visual grid showing each floor's slots with color-coded status |
| **Search Vehicle** | Find a parked vehicle by plate number or ticket ID |
| **Rate Configuration** | Admin can update hourly rates and slot counts |
| **Dark Mode** | Toggle between light and dark themes |

---

## Proposed Changes

### Project Structure

```
stp project2/
├── index.html              ← Single entry point
├── css/
│   ├── variables.css       ← Design tokens (colors, spacing, fonts)
│   ├── base.css            ← Reset, typography, global styles
│   ├── components.css      ← Buttons, cards, modals, badges
│   ├── layout.css          ← Sidebar, grid, responsive layout
│   └── pages.css           ← Page-specific styles (dashboard, entry, exit, etc.)
├── js/
│   ├── app.js              ← App initialization, router, theme toggle
│   ├── store.js            ← localStorage data layer (CRUD for slots, tickets, config)
│   ├── parking.js          ← Core logic: allocation, billing, ticket generation
│   ├── dashboard.js        ← Admin dashboard charts & stats rendering
│   ├── entry.js            ← Entry gate UI logic
│   ├── exit.js             ← Exit gate UI logic
│   ├── search.js           ← Vehicle search logic
│   ├── history.js          ← Transaction history & reports
│   ├── config.js           ← Admin config panel logic
│   └── utils.js            ← Helpers (date formatting, ID generation, etc.)
└── assets/
    └── (generated images for branding)
```

---

### Design System — `css/variables.css` & `css/base.css`
#### [NEW] [variables.css](file:///c:/Users/Kartik/OneDrive/Desktop/stp%20project2/css/variables.css)
- CSS custom properties for a premium dark-mode-first palette
- Colors: Deep navy/slate backgrounds, electric blue & emerald accents, warm amber for warnings
- Typography: Google Font "Inter" for UI, "JetBrains Mono" for ticket IDs
- Spacing scale, border radii, shadows, glassmorphism blur values
- Smooth transition defaults

#### [NEW] [base.css](file:///c:/Users/Kartik/OneDrive/Desktop/stp%20project2/css/base.css)
- CSS reset, box-sizing, smooth scrolling
- Body defaults, scrollbar styling
- Light theme overrides via `[data-theme="light"]`

---

### Component Styles — `css/components.css` & `css/layout.css`
#### [NEW] [components.css](file:///c:/Users/Kartik/OneDrive/Desktop/stp%20project2/css/components.css)
- `.btn`, `.btn-primary`, `.btn-danger`, `.btn-ghost` — gradient buttons with hover glow
- `.card` — glassmorphism cards with backdrop-filter
- `.modal` — centered overlay modals with slide-in animation
- `.badge` — status badges (Available, Occupied, Reserved, Charging)
- `.slot-cell` — individual parking slot in the grid visualization
- `.ticket-card` — styled ticket printout with dashed border
- `.stat-card` — dashboard metric card with icon + value + trend
- `.toast` — notification toasts (success/error/info)
- `.progress-ring` — circular occupancy gauge

#### [NEW] [layout.css](file:///c:/Users/Kartik/OneDrive/Desktop/stp%20project2/css/layout.css)
- Sidebar navigation with icons and active state
- Main content area with header bar
- Responsive grid for dashboard cards
- Mobile-friendly collapsible sidebar

---

### Page Styles — `css/pages.css`
#### [NEW] [pages.css](file:///c:/Users/Kartik/OneDrive/Desktop/stp%20project2/css/pages.css)
- Dashboard: stat cards grid, occupancy chart area, recent activity feed
- Entry/Exit: centered form cards with vehicle type selector
- Parking Map: color-coded slot grid with floor tabs
- History: sortable table with filters
- Config: form sections for rates and slot management

---

### Main HTML — `index.html`
#### [NEW] [index.html](file:///c:/Users/Kartik/OneDrive/Desktop/stp%20project2/index.html)
- Single-page app shell with sidebar navigation
- Pages: Dashboard, Entry Gate, Exit Gate, Parking Map, Search, History, Settings
- All pages as `<section>` elements toggled by JS router
- Google Fonts link (Inter + JetBrains Mono)
- SEO meta tags, favicon

---

### Data Layer — `js/store.js`
#### [NEW] [store.js](file:///c:/Users/Kartik/OneDrive/Desktop/stp%20project2/js/store.js)
- `ParkingStore` class wrapping localStorage
- Data schema:
  - `config`: slot counts per type, rates, VIP multiplier, lost ticket penalty
  - `slots`: array of `{ id, floor, zone, type, status, ticketId, vehicleNumber }`
  - `tickets`: array of `{ id, vehicleType, vehicleNumber, slotId, entryTime, exitTime, amount, status, isVIP, isLost }`
- Methods: `getAvailableSlots(type)`, `allocateSlot(type, isVIP)`, `freeSlot(slotId)`, `createTicket()`, `closeTicket()`, `getStats()`, `getHistory(filters)`
- Auto-initialization with default config on first load

---

### Core Logic — `js/parking.js`
#### [NEW] [parking.js](file:///c:/Users/Kartik/OneDrive/Desktop/stp%20project2/js/parking.js)
- `allocateNearestSlot(vehicleType, isVIP)` — finds lowest-ID free slot in the matching zone
- `calculateBill(ticket)` — computes duration, applies rate, EV surcharge, VIP premium
- `generateTicketId()` — unique 8-char alphanumeric ID
- `handleLostTicket(vehicleNumber)` — lookup by plate, apply penalty
- `getOccupancyStats()` — per-type fill %, revenue totals, peak hours

---

### Entry Gate UI — `js/entry.js`
#### [NEW] [entry.js](file:///c:/Users/Kartik/OneDrive/Desktop/stp%20project2/js/entry.js)
- Vehicle type selector (icon cards for Bike/Car/SUV/EV)
- VIP toggle switch
- Vehicle number input
- "Generate Ticket" button → allocates slot → shows animated ticket card
- Ticket card: ID, slot number, floor, entry time, vehicle info — with a "Print" button

---

### Exit Gate UI — `js/exit.js`
#### [NEW] [exit.js](file:///c:/Users/Kartik/OneDrive/Desktop/stp%20project2/js/exit.js)
- Ticket ID input field with scan animation
- "Lost Ticket?" toggle → switches to vehicle number lookup
- Bill breakdown: duration, base rate, surcharges, total
- "Process Payment" button → marks slot free → success animation
- Receipt card with download option

---

### Admin Dashboard — `js/dashboard.js`
#### [NEW] [dashboard.js](file:///c:/Users/Kartik/OneDrive/Desktop/stp%20project2/js/dashboard.js)
- Stat cards: Total Slots, Occupied, Available, Today's Revenue
- Occupancy donut chart (pure CSS/SVG, no library)
- Per-type occupancy bars with animated fill
- Recent activity feed (last 10 entry/exit events)
- Revenue trend (today vs yesterday comparison)

---

### Parking Map — part of `js/app.js`
- Multi-floor tab navigation
- Grid of slot cells, color-coded:
  - 🟢 Green = Available
  - 🔴 Red = Occupied
  - 🟡 Amber = Reserved/VIP
  - ⚡ Blue = EV Charging
- Click a slot → shows details popover (ticket ID, vehicle, duration)
- Real-time updates as vehicles enter/exit

---

### Search & History — `js/search.js` & `js/history.js`
#### [NEW] [search.js](file:///c:/Users/Kartik/OneDrive/Desktop/stp%20project2/js/search.js)
- Search by ticket ID or vehicle number
- Shows current slot, duration, estimated bill

#### [NEW] [history.js](file:///c:/Users/Kartik/OneDrive/Desktop/stp%20project2/js/history.js)
- Filterable/sortable transaction table
- Date range filter, vehicle type filter, status filter
- Export to CSV button
- Summary stats at top (total vehicles, avg duration, total revenue)

---

### Config Panel — `js/config.js`
#### [NEW] [config.js](file:///c:/Users/Kartik/OneDrive/Desktop/stp%20project2/js/config.js)
- Editable rate card (per vehicle type)
- Slot count configuration
- VIP multiplier setting
- Lost ticket penalty setting
- "Reset All Data" with confirmation modal

---

### Utilities — `js/utils.js`
#### [NEW] [utils.js](file:///c:/Users/Kartik/OneDrive/Desktop/stp%20project2/js/utils.js)
- `formatDuration(ms)` — human-readable duration
- `formatCurrency(amount)` — ₹ formatted
- `formatDateTime(date)` — locale-aware timestamp
- `generateId(length)` — random alphanumeric
- `showToast(message, type)` — notification system
- `debounce()`, `throttle()` — performance helpers

---

## UI Design Vision

The interface will feature:
- **Dark mode default** with a sleek navy/charcoal palette and electric blue accents
- **Glassmorphism cards** with frosted-glass backgrounds and subtle borders
- **Smooth micro-animations** — slot status changes, ticket generation, payment processing
- **Gradient accent buttons** that glow on hover
- **Circular progress gauges** for occupancy visualization
- **Color-coded parking grid** that feels like a real parking map
- **Animated transitions** between pages
- **Responsive design** — works on desktop, tablet, and mobile

---

## Verification Plan

### Manual Verification
1. **Entry flow** — Select each vehicle type → verify slot allocation → check ticket display
2. **Exit flow** — Enter ticket ID → verify bill calculation → process payment → confirm slot freed
3. **Lost ticket** — Trigger lost ticket flow → verify penalty applied
4. **VIP parking** — Toggle VIP → verify premium slot allocation and pricing
5. **EV charging** — Allocate EV slot → verify charging surcharge in bill
6. **Dashboard** — Verify stats update in real-time after entry/exit operations
7. **Parking map** — Verify color-coded slots update correctly
8. **Search** — Search by ticket ID and vehicle number
9. **History** — Verify filters, sorting, and CSV export
10. **Config** — Change rates → verify new rates apply to subsequent tickets
11. **Responsive** — Test on different screen widths
12. **Theme toggle** — Switch between dark/light modes
