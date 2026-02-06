# Visual Architecture & System Design
## Grocery Store Windows App with WhatsApp Integration

---

## 🏗️ COMPLETE SYSTEM ARCHITECTURE

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          WINDOWS DESKTOP APPLICATION                      │
│  ┌──────────────────────────────────────────────────────────────────┐   │
│  │                      ELECTRON MAIN PROCESS                        │   │
│  │  • Window management                                             │   │
│  │  • Native integrations                                           │   │
│  │  • File system access                                            │   │
│  │  • System notifications                                          │   │
│  └────────────────────────────┬─────────────────────────────────────┘   │
│                               │                                          │
│          ┌────────────────────┼────────────────────┐                     │
│          ▼                    ▼                    ▼                     │
│  ┌──────────────────┐ ┌──────────────────┐ ┌──────────────────┐        │
│  │ Renderer Process │ │  SQLite3 Local   │ │   IPC Bridge     │        │
│  │ (UI - HTML/CSS)  │ │   Database       │ │  (Secure Comms)  │        │
│  │                  │ │                  │ │                  │        │
│  │ • Dashboard      │ │ • users table    │ │ • Query DB       │        │
│  │ • Inventory      │ │ • products table │ │ • Notifications  │        │
│  │ • Orders         │ │ • POs table      │ │ • File ops       │        │
│  │ • Suppliers      │ │ • Deliveries     │ │ • System calls   │        │
│  │ • Tracking       │ │ • Alerts         │ │                  │        │
│  │ • Settings       │ │ • Message logs   │ │                  │        │
│  └────────┬─────────┘ └──────────────────┘ └────────────────────┘       │
│           │                                                              │
└───────────┼──────────────────────────────────────────────────────────────┘
            │ localhost:3001
            ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    NODE.JS EXPRESS BACKEND SERVER                        │
│  ┌──────────────────────────────────────────────────────────────────┐   │
│  │                    API Routes                                     │   │
│  │  ├─ /api/suppliers              (CRUD operations)               │   │
│  │  ├─ /api/orders                 (PO management)                 │   │
│  │  ├─ /api/deliveries             (Tracking updates)              │   │
│  │  ├─ /api/inventory              (Stock management)              │   │
│  │  └─ /api/whatsapp               (Message handling)              │   │
│  └─────────────────────────────────┬──────────────────────────────┘   │
│                                    │                                    │
│          ┌─────────────────────────┴──────────────────────┐            │
│          ▼                                                ▼            │
│  ┌──────────────────────┐                      ┌──────────────────┐   │
│  │  WhatsApp Service    │                      │ Webhook Handler  │   │
│  │                      │                      │                  │   │
│  │ • sendPO()           │                      │ Receives:        │   │
│  │ • sendUpdate()       │                      │ • Confirmations  │   │
│  │ • sendAlert()        │◄─────────────────────► • Status updates │   │
│  │ • formatMessage()    │                      │ • Photos         │   │
│  │ • parseResponse()    │                      │ • Location data  │   │
│  │                      │                      │                  │   │
│  └──────────┬───────────┘                      └──────────────────┘   │
│             │                                                          │
└─────────────┼──────────────────────────────────────────────────────────┘
              │ HTTPS/API Calls
              ▼
┌─────────────────────────────────────────────────────────────────────────┐
│              WHATSAPP CLOUD BUSINESS API (Meta Servers)                 │
│  ┌──────────────────────────────────────────────────────────────────┐   │
│  │  • Outbound Messages    (Send to suppliers)                     │   │
│  │  • Inbound Webhooks     (Receive confirmations/updates)         │   │
│  │  • Message Status       (Sent/Delivered/Read)                   │   │
│  │  • Template Management  (Pre-approved message formats)          │   │
│  └──────────────────────────────────────────────────────────────────┘   │
│                                    │                                    │
│                    ┌───────────────┴────────────────┐                   │
│                    ▼                                ▼                   │
│  ┌──────────────────────────┐         ┌─────────────────────────┐     │
│  │ Supplier WhatsApp Client │         │ Supplier WhatsApp App   │     │
│  │ (Phone/Device)           │         │ (Phone/Tablet)          │     │
│  │                          │         │                         │     │
│  │ Receives: Purchase Order │◄────────► Sends: Confirmations   │     │
│  │           Updates        │         │       Status Updates    │     │
│  │           Alerts         │         │       Photos/Proof      │     │
│  │           Invoices       │         │       Location Data     │     │
│  │                          │         │                         │     │
│  └──────────────────────────┘         └─────────────────────────┘     │
│                                                                        │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 📱 USER INTERACTION FLOW

### Daily User Journey in the App

```
USER OPENS APP
        ▼
┌──────────────────────────────┐
│  Electron launches .exe       │
│  App loads from disk          │
│  Connects to SQLite           │
└────────────┬─────────────────┘
             ▼
┌──────────────────────────────┐
│  Main Dashboard Shows:        │
│  • Today's stats              │
│  • Low stock items            │
│  • Pending orders             │
│  • Deliveries in progress     │
└────────────┬─────────────────┘
             ▼
      USER ACTIONS
      
      ┌─────────────────────┐
      │                     │
      ▼                     ▼
┌─────────────────┐   ┌──────────────────┐
│ VIEW INVENTORY  │   │ CREATE PURCHASE  │
└────────┬────────┘   │ ORDER            │
         │            └────────┬─────────┘
         │                     │
    ┌────▼─────────────────────▼────┐
    │  Low Stock Item Detected:     │
    │  • Milk: 3 units (Min: 20)    │
    └────┬─────────────────────────┘
         │
         ▼
    ┌─────────────────────────────┐
    │ AUTO-CREATE PO              │
    │ • Generate PO number        │
    │ • Calculate total (AED)     │
    │ • Get supplier details      │
    └────┬────────────────────────┘
         │
         ▼
    ┌─────────────────────────────┐
    │ FORMAT WHATSAPP MESSAGE     │
    │ • Include PO details        │
    │ • Add confirmation buttons  │
    │ • Add ETA information       │
    └────┬────────────────────────┘
         │
         ▼
    ┌─────────────────────────────┐
    │ SEND TO BACKEND SERVER      │
    │ (via IPC → Express API)     │
    └────┬────────────────────────┘
         │
         ▼
    ┌─────────────────────────────┐
    │ BACKEND PROCESSES MESSAGE   │
    │ • Validates data            │
    │ • Logs to database          │
    │ • Calls WhatsApp API        │
    └────┬────────────────────────┘
         │
         ▼
    ┌─────────────────────────────┐
    │ SEND VIA WHATSAPP           │
    │ POST to Meta Cloud API      │
    │ Recipient: Supplier phone   │
    └────┬────────────────────────┘
         │
         ▼
    ┌─────────────────────────────┐
    │ IN-APP NOTIFICATION         │
    │ "✅ PO sent to Fresh Dairy" │
    │ "Awaiting confirmation..."  │
    └────┬────────────────────────┘
         │
         ▼
    ┌─────────────────────────────┐
    │ WAITING FOR SUPPLIER        │
    │ • User continues using app  │
    │ • Backend listens to webhook│
    │ • Will notify when response │
    └────┬────────────────────────┘
         │
         ▼
    ┌─────────────────────────────┐
    │ SUPPLIER CONFIRMS VIA       │
    │ WHATSAPP: "✅ Confirmed"    │
    └────┬────────────────────────┘
         │
         ▼
    ┌─────────────────────────────┐
    │ WEBHOOK RECEIVES MESSAGE    │
    │ • Extracts PO number        │
    │ • Updates database status   │
    │ • Sends notification to app │
    └────┬────────────────────────┘
         │
         ▼
    ┌─────────────────────────────┐
    │ APP RECEIVES UPDATE         │
    │ • PO status → "Confirmed"   │
    │ • Desktop notification pops │
    │ • In-app badge updates      │
    └────┬────────────────────────┘
         │
         ▼
    ┌─────────────────────────────┐
    │ TRACKING PAGE SHOWS         │
    │ ✅ Order Confirmed (2:35pm) │
    │ 📍 In Transit (awaiting)    │
    └────────────────────────────┘
```

---

## 📊 DATABASE SCHEMA VISUALIZATION

```
USERS TABLE
┌──────────┬─────────┬──────────┬──────────┬───────────┐
│ id (PK)  │ name    │ email    │ phone    │ password  │
├──────────┼─────────┼──────────┼──────────┼───────────┤
│ 1        │ Ahmed   │ a@ex.com │ 0501234  │ ***       │
│ 2        │ Fatima  │ f@ex.com │ 0502345  │ ***       │
└──────────┴─────────┴──────────┴──────────┴───────────┘

SUPPLIERS TABLE
┌────────┬──────────────────┬──────────────┬────────────────┐
│ id (PK)│ name             │ phone        │ whatsapp_no    │
├────────┼──────────────────┼──────────────┼────────────────┤
│ 1      │ Fresh Dairy Co.  │ 04-1234567   │ +971501234567  │
│ 2      │ Green Produce    │ 04-2345678   │ +971502345678  │
└────────┴──────────────────┴──────────────┴────────────────┘

PRODUCTS TABLE
┌────┬─────────┬──────────┬──────────┬──────────┬─────────────┐
│ id │ name    │ price_   │ quantity │ category │ reorder_    │
│    │         │ aed      │          │          │ point       │
├────┼─────────┼──────────┼──────────┼──────────┼─────────────┤
│ 1  │ Milk    │ 12.50    │ 45       │ Dairy    │ 20          │
│ 2  │ Bread   │ 8.50     │ 120      │ Bakery   │ 50          │
│ 3  │ Eggs    │ 18.99    │ 200      │ Dairy    │ 100         │
└────┴─────────┴──────────┴──────────┴──────────┴─────────────┘
             ▲
             │ Foreign Key
             │
PURCHASE_ORDERS TABLE
┌───────┬──────────┬──────────┬──────────┬──────────┬─────────┐
│ id(PK)│ po_no    │ supplier │ items    │ total_   │ status  │
│       │          │ _id(FK)  │ _json    │ aed      │         │
├───────┼──────────┼──────────┼──────────┼──────────┼─────────┤
│ 1     │ PO-17122│ 1 ───────┼ [{...}]  │ 656.25   │ pending │
│ 2     │ PO-17121│ 1 ───────┼ [{...}]  │ 425.50   │ confirm │
└───────┴──────────┴──────────┴──────────┴──────────┴─────────┘
             │
             │ Has One
             ▼
DELIVERIES TABLE
┌────┬───────────┬─────────┬───────────┬──────────┬─────────┐
│ id │ po_id (FK)│ status  │ driver    │ location │ eta     │
├────┼───────────┼─────────┼───────────┼──────────┼─────────┤
│ 1  │ 1 ────────┼ shipped │ Ahmed     │ Dubai    │ 3:30pm  │
│ 2  │ 2 ────────┼ pending │ TBD       │ -        │ -       │
└────┴───────────┴─────────┴───────────┴──────────┴─────────┘

WHATSAPP_LOGS TABLE
┌────┬───────────┬──────────────┬──────────┬──────────┐
│ id │ phone     │ message      │ direction│ timestamp│
├────┼───────────┼──────────────┼──────────┼──────────┤
│ 1  │ +97150... │ "📦 New PO.."│ outbound │ 2:30 pm  │
│ 2  │ +97150... │ "✅ Confirm" │ inbound  │ 2:32 pm  │
│ 3  │ +97150... │ "On the way" │ inbound  │ 3:00 pm  │
└────┴───────────┴──────────────┴──────────┴──────────┘
```

---

## 🔄 MESSAGE FLOW SEQUENCE DIAGRAM

```
┌────────┐                ┌────────────┐                ┌──────────┐
│  User  │                │  App       │                │ WhatsApp │
│ (Admin)│                │  Backend   │                │  API     │
└───┬────┘                └─────┬──────┘                └────┬─────┘
    │                           │                           │
    │ 1. Click "Create PO"      │                           │
    │──────────────────────────►│                           │
    │                           │                           │
    │                           │ 2. Query DB for supplier  │
    │                           │ (fetch WhatsApp number)   │
    │                           │                           │
    │                           │ 3. Format message         │
    │                           │                           │
    │                           │ 4. Send POST request      │
    │                           │──────────────────────────►│
    │                           │                           │
    │                           │ 5. Message delivered      │
    │                           │◄──────────────────────────│
    │                           │                           │
    │ 6. Show notification      │                           │
    │◄──────────────────────────│                           │
    │ "✅ PO sent"              │                           │
    │                           │                           │
    │                           │ 7. Backend logs message   │
    │                           │ to whatsapp_logs table    │
    │                           │                           │
    │                           │ 8. Webhook waiting...     │
    │                           │                           │
    │         [Time passes...]  │                           │
    │                           │                           │
    │                           │ 9. Supplier replies       │
    │                           │◄──────────────────────────│
    │                           │ "✅ Confirmed"           │
    │                           │                           │
    │                           │ 10. Webhook receives msg  │
    │                           │ (POST /webhook)           │
    │                           │                           │
    │                           │ 11. Parse & update DB     │
    │                           │ (PO status = confirmed)   │
    │                           │                           │
    │ 12. Receive notification  │                           │
    │◄──────────────────────────│                           │
    │ "📦 Order Confirmed"      │                           │
    │                           │                           │
    │ 13. Refresh tracking page │                           │
    │──────────────────────────►│                           │
    │                           │                           │
    │ 14. Shows updated status  │                           │
    │◄──────────────────────────│                           │
    │ ✅ Confirmed (2:35pm)    │                           │
    │                           │                           │
```

---

## 🎨 UI/UX FLOW - NEW WHATSAPP FEATURES

### Purchase Orders Management Page (New)

```
╔════════════════════════════════════════════════════════╗
║  PURCHASE ORDERS                          [ADMIN PANEL]║
╠════════════════════════════════════════════════════════╣
║                                                        ║
║  [🔄 Refresh] [➕ New PO] [📊 Reports] [⚙️ Settings]  ║
║                                                        ║
║  ┌──────────────────────────────────────────────────┐ ║
║  │ Quick Actions:                                   │ ║
║  │ • Low Stock: Milk (3 units) [Create PO] ✓       │ ║
║  │ • Low Stock: Bread (8 units) [Create PO] ✓      │ ║
║  └──────────────────────────────────────────────────┘ ║
║                                                        ║
║  PENDING POs                                           ║
║  ┌─────────────────────────────────────────────────┐  ║
║  │ PO#  │ Supplier         │ Items    │ Total │ Sta. │  ║
║  ├──────┼──────────────────┼──────────┼───────┼──────┤  ║
║  │17121 │ Fresh Dairy Co.  │ Milk (50)│ AED65 │ ✓ PND│  ║
║  │17120 │ Green Produce    │ Apples(1)│ AED32 │ 📱 ✓ │  ║
║  │17119 │ Quick Supply Co. │ Eggs (10)│ AED19 │ 📱 ✓ │  ║
║  └─────────────────────────────────────────────────┘  ║
║                                                        ║
║  CONFIRMED POs (Ready to deliver)                     ║
║  ┌─────────────────────────────────────────────────┐  ║
║  │ PO#  │ Supplier         │ Status        │ ETA   │  ║
║  ├──────┼──────────────────┼───────────────┼───────┤  ║
║  │17118 │ Fresh Dairy Co.  │ 🚚 In Transit │ 3 hrs │  ║
║  │17117 │ Green Produce    │ ✨ Delivered  │ Done  │  ║
║  └─────────────────────────────────────────────────┘  ║
║                                                        ║
║  PO DETAILS (When selected)                            ║
║  ┌─────────────────────────────────────────────────┐  ║
║  │ PO-17121 │ Fresh Dairy Co. │ 💬 Supplier       │  ║
║  │                                                  │  ║
║  │ Status Timeline:                                 │  ║
║  │ ✅ Created (2:30 PM)                             │  ║
║  │ ✅ Sent to WhatsApp (2:30 PM)                    │  ║
║  │ ✅ Confirmed by supplier (2:35 PM)              │  ║
║  │ 📍 In Transit (3:00 PM)                          │  ║
║  │ ⏳ Awaiting Delivery...                          │  ║
║  │                                                  │  ║
║  │ [📱 View Messages] [📞 Call] [📧 Email]         │  ║
║  └─────────────────────────────────────────────────┘  ║
║                                                        ║
║  SUPPLIER CONVERSATION                                ║
║  ┌─────────────────────────────────────────────────┐  ║
║  │ Fresh Dairy Co. (+971501234567)                 │  ║
║  │ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━  │  ║
║  │                                                  │  ║
║  │ YOU: 📦 New Purchase Order                      │  ║
║  │      PO-17121 - Milk 50 units                   │  ║
║  │      Total: AED 656.25                          │  ║
║  │      [Sent via WhatsApp at 2:30 PM]            │  ║
║  │                                                  │  ║
║  │ SUPPLIER: ✅ Confirmed!                         │  ║
║  │           Shipping today                        │  ║
║  │           ETA: Tomorrow 3 PM                    │  ║
║  │           [Received at 2:35 PM]                │  ║
║  │                                                  │  ║
║  │ YOU: Thanks! Looking forward to it.             │  ║
║  │                                                  │  ║
║  │ 📝 Type message...  [📎 Attach] [📤 Send]      │  ║
║  └─────────────────────────────────────────────────┘  ║
║                                                        ║
╚════════════════════════════════════════════════════════╝
```

---

## 📍 Delivery Tracking Page (New)

```
╔═══════════════════════════════════════════════════════╗
║  ACTIVE DELIVERIES                                    ║
╠═══════════════════════════════════════════════════════╣
║                                                       ║
║  TOTAL IN TRANSIT: 3 deliveries                      ║
║  EXPECTED TODAY: 2 deliveries                        ║
║                                                       ║
║  DELIVERY 1: PO-17118                                ║
║  ┌────────────────────────────────────────────────┐  ║
║  │ Fresh Dairy Co. - Milk (50 units)              │  ║
║  │ Order Date: 17 Dec, 2:30 PM                    │  ║
║  │ Status: 🚚 IN TRANSIT                          │  ║
║  │ Driver: Ahmed (Gold car, ABC-1234)             │  ║
║  │                                                 │  ║
║  │ Location Timeline:                              │  ║
║  │ ✅ Warehouse   (2:45 PM) - Picked up           │  ║
║  │ ✅ Port Area   (3:15 PM) - Passing through     │  ║
║  │ 📍 Dubai Marina (3:45 PM) - Current location   │  ║
║  │ ⏳ Your Area   (4:15 PM) - ETA                 │  ║
║  │                                                 │  ║
║  │ 📍 Live Map [View on Map]                      │  ║
║  │ 📞 Call Driver +971501111111                   │  ║
║  │ 💬 Message Driver                              │  ║
║  │ 📸 Photo Proof [Not yet received]               │  ║
║  │                                                 │  ║
║  │ ✅ [Mark as Delivered]                         │  ║
║  └────────────────────────────────────────────────┘  ║
║                                                       ║
║  DELIVERY 2: PO-17117                                ║
║  ┌────────────────────────────────────────────────┐  ║
║  │ Green Produce - Apples (100 units)             │  ║
║  │ Order Date: 16 Dec, 5:00 PM                    │  ║
║  │ Status: ✨ DELIVERED                           │  ║
║  │                                                 │  ║
║  │ ✅ Delivered on: 17 Dec, 1:30 PM              │  ║
║  │ 📸 Photo Proof: [Attached]                     │  ║
║  │ 📊 Inventory: +100 units received              │  ║
║  │                                                 │  ║
║  │ [View Full Details]                            │  ║
║  └────────────────────────────────────────────────┘  ║
║                                                       ║
║  DELIVERY 3: PO-17116                                ║
║  ┌────────────────────────────────────────────────┐  ║
║  │ Quick Supply Co. - Eggs (200 units)            │  ║
║  │ Order Date: 15 Dec, 3:00 PM                    │  ║
║  │ Status: ⏳ AWAITING PICKUP                     │  ║
║  │                                                 │  ║
║  │ Current Status: Supplier preparing items       │  ║
║  │ Expected Shipment: Tomorrow, 9:00 AM          │  ║
║  │                                                 │  ║
║  │ 📞 Contact Supplier +971502345678              │  ║
║  │ 💬 Send WhatsApp reminder                      │  ║
║  │                                                 │  ║
║  │ [Details]                                      │  ║
║  └────────────────────────────────────────────────┘  ║
║                                                       ║
╚═══════════════════════════════════════════════════════╝
```

---

## 📊 Inventory Alerts System (New)

```
DAILY 9:00 AM → Generate Report
         ▼
┌─────────────────────────────────┐
│ Analyze all products            │
│ • Current stock vs minimum      │
│ • Consumption rate              │
│ • Days until stockout           │
└────────────┬────────────────────┘
             ▼
┌─────────────────────────────────┐
│ Generate WhatsApp Alert Message │
└────────────┬────────────────────┘
             ▼
┌─────────────────────────────────────────────────────────┐
│ 📊 DAILY INVENTORY REPORT - 17 Dec 2025                │
│                                                         │
│ ✅ GOOD STOCK:                                         │
│ • Bananas: 150 units (Min: 50) - 3 days supply       │
│ • Apples: 200 units (Min: 100) - 5 days supply       │
│                                                         │
│ ⚠️ LOW STOCK (ACTION REQUIRED):                        │
│ • Milk: 3 units (Min: 20) - CRITICAL! 1 day supply   │
│ • Bread: 8 units (Min: 15) - WARNING! 2 days supply  │
│ • Eggs: 12 units (Min: 25) - CAUTION! 3 days supply  │
│                                                         │
│ RECENT PO STATUS:                                       │
│ • PO-17122101: Milk (50u) - In Transit (ETA: Today)  │
│ • PO-17122102: Bread (30u) - Confirmed (ETA: Tmrw)   │
│                                                         │
│ Suggested Actions:                                      │
│ 1️⃣ Create Eggs PO (recommend 100+ units)             │
│ 2️⃣ Follow up: Milk delivery tracking                  │
│ 3️⃣ Adjust min reorder for Bread                       │
│                                                         │
│ Total Inventory Value: AED 15,450                       │
│ Stock Turnover: 95% this week                           │
└─────────────────────────────────────────────────────────┘
             ▼
┌─────────────────────────────────┐
│ Send to Admin WhatsApp          │
│ + In-app Notification           │
│ + Alert Badge on Dashboard      │
└─────────────────────────────────┘
```

---

## 🎯 AUTOMATION DECISION TREE

```
Product Stock Check (Hourly)
          │
          ▼
   ┌─ Is stock < Minimum? ─┐
   │                       │
   NO                      YES
   │                       │
   │                       ▼
   │            ┌─ Days until stockout < 2? ─┐
   │            │                            │
   │            NO                           YES
   │            │                            │
   │            │                            ▼
   │            │                 ┌─ Is supplier responsive? ─┐
   │            │                 │ (Check history)          │
   │            │                 │                          │
   │            │                 NO                         YES
   │            │                 │                          │
   │            │                 ▼                          ▼
   │            │          ┌─────────────────┐    ┌──────────────────┐
   │            │          │ Send SMS Alert  │    │ AUTO-CREATE PO   │
   │            │          │ + Email Alert   │    │ + Send via WA     │
   │            │          │ (Manual action) │    │ (Automated)      │
   │            │          └─────────────────┘    └──────────────────┘
   │            │                                          │
   │            └──────────────┬─────────────────────────┘
   │                           │
   ▼                           ▼
NO ACTION            ┌──────────────────┐
                     │ Wait for response │
                     │ Send reminder     │
                     │ after 1 hour      │
                     └──────────────────┘
```

---

## 💾 DATA FLOW DURING SYNC

```
LOCAL APP                 BACKEND SERVER            WHATSAPP API
(Electron)                (Express)                 (Meta)
    │                         │                         │
    │ 1. User adds PO         │                         │
    ├────────────────────────►│                         │
    │                         │ 2. Validate             │
    │                         │ 3. Store in DB          │
    │                         │                         │
    │                         │ 4. Format message       │
    │                         │ 5. Send to WhatsApp     │
    │                         ├────────────────────────►│
    │                         │                         │ 6. Queue msg
    │ 7. Show notification    │                         │
    │◄─────────────────────────────────────────────────●│
    │ "Sent"                  │◄────────────────────────│
    │                         │ 8. Delivery receipt     │
    │                         │                         │
    │                         │ 9. Log in DB            │
    │                         │                         │
    │ (App continues running) │                         │
    │                         │ (Backend listening...)  │
    │                         │                         │
    │                         │                         │ 10. Supplier
    │                         │                         │     replies
    │                         │◄────────────────────────│
    │                         │ "✅ Confirmed"          │
    │                         │                         │
    │                         │ 11. Webhook receives    │
    │                         │ 12. Parse message       │
    │                         │ 13. Update DB           │
    │                         │ 14. Send to IPC         │
    │◄────────────────────────│                         │
    │ Updated PO status       │                         │
    │                         │                         │
    │ 15. Refresh UI          │                         │
    │ 16. Show notification   │                         │
    └─────────────────────────┴─────────────────────────┘
```

---

## 🔐 SECURITY LAYERS

```
┌─────────────────────────────────────┐
│     USER INTERFACE (Electron)        │
│     ├─ Context Isolation Enabled    │
│     └─ Node Integration Disabled    │
└──────────────┬──────────────────────┘
               │
               ▼ (Secure IPC)
┌─────────────────────────────────────┐
│        IPC PRELOAD BRIDGE            │
│     ├─ Validates all requests       │
│     ├─ Limits exposed functions     │
│     └─ Type checking enabled        │
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│      ELECTRON MAIN PROCESS          │
│     ├─ Database access control      │
│     ├─ File system sandbox          │
│     └─ Permission checks            │
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│        LOCAL SQLITE DATABASE        │
│     ├─ Encrypted at rest (optional) │
│     ├─ Access logs maintained       │
│     └─ Backup on schedule           │
└──────────────┬──────────────────────┘
               │
               ▼ (HTTPS Only)
┌─────────────────────────────────────┐
│    EXPRESS BACKEND SERVER (Local)   │
│     ├─ Input validation             │
│     ├─ Rate limiting                │
│     └─ CORS restrictions            │
└──────────────┬──────────────────────┘
               │
               ▼ (SSL/TLS)
┌─────────────────────────────────────┐
│     WHATSAPP CLOUD API (HTTPS)      │
│     ├─ Token-based auth             │
│     ├─ End-to-end encryption        │
│     └─ Webhook signature verification│
└─────────────────────────────────────┘
```

---

**This visual guide shows the complete system architecture, workflows, database design, and security layers of your Windows app with WhatsApp integration!**
