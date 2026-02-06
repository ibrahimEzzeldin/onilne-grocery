# Windows App + WhatsApp Integration - Implementation Guide
## Getting Started with Your Grocery Store App

---

## 🚀 QUICK START (Choose Your Path)

### Option 1: Electron.js (Recommended) ⭐
**Best for:** Cross-platform, native Windows feel, offline support

```bash
# Initialize Electron Project
mkdir grocery-store-windows-app
cd grocery-store-windows-app
npm init -y
npm install electron --save-dev
npm install electron-builder --save-dev
```

### Option 2: NW.js
**Best for:** Simpler setup, faster development

### Option 3: Tauri
**Best for:** Lightweight, small file size, Rust backend

---

## 📋 STEP-BY-STEP IMPLEMENTATION

### STEP 1: Project Structure Setup

Create this folder structure:

```
grocery-store-windows-app/
├── main.js                          # Electron main process
├── preload.js                       # IPC communication
├── package.json                     # Project dependencies
├── src/                             # Your current HTML/CSS/JS
│   ├── index.html
│   ├── admin.html
│   ├── inventory.html
│   ├── orders.html
│   ├── profile.html
│   ├── settings.html
│   ├── style.css
│   └── functions.js
├── backend/                         # Node.js Express server
│   ├── server.js
│   ├── package.json
│   ├── db/
│   │   ├── database.js
│   │   └── schema.sql
│   ├── routes/
│   │   ├── suppliers.js
│   │   ├── orders.js
│   │   ├── whatsapp.js
│   │   └── deliveries.js
│   └── services/
│       └── whatsappService.js
└── assets/                          # App icons
    ├── icon.png
    └── icon.ico
```

---

### STEP 2: Install Dependencies

#### Frontend (Electron App):
```bash
npm install
npm install sqlite3 --save
npm install ipc-main ipc-renderer
```

#### Backend (WhatsApp Integration):
```bash
cd backend
npm init -y
npm install express --save
npm install sqlite3 --save
npm install axios --save
npm install dotenv --save
npm install cors --save
npm install body-parser --save
```

---

### STEP 3: Create main.js (Electron Entry Point)

```javascript
const { app, BrowserWindow, Menu, ipcMain, dialog } = require('electron');
const path = require('path');
const isDev = require('electron-is-dev');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 800,
    minHeight: 600,
    icon: path.join(__dirname, 'assets/icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
    },
  });

  const startUrl = isDev
    ? 'http://localhost:3000'
    : `file://${path.join(__dirname, '../build/index.html')}`;

  mainWindow.loadURL(`file://${path.join(__dirname, 'src/index.html')}`);

  if (isDev) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.on('ready', createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});

// IPC Handlers for Database
ipcMain.handle('db:query', async (event, query, params) => {
  // Will be implemented with SQLite3
});

// IPC Handlers for WhatsApp
ipcMain.handle('whatsapp:send-po', async (event, supplierPhone, poDetails) => {
  // Send PO via WhatsApp
});

ipcMain.handle('whatsapp:get-status', async (event, poNumber) => {
  // Get delivery status from WhatsApp
});
```

---

### STEP 4: Create Database Schema (SQLite3)

**File: backend/db/schema.sql**

```sql
-- Users Table
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  phone TEXT,
  avatar_color TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Products/Inventory Table
CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  price_aed REAL NOT NULL,
  quantity INTEGER NOT NULL,
  category TEXT,
  reorder_point INTEGER DEFAULT 10,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Suppliers Table (NEW)
CREATE TABLE IF NOT EXISTS suppliers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT,
  whatsapp_number TEXT UNIQUE NOT NULL,
  email TEXT,
  payment_terms TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Purchase Orders Table (NEW)
CREATE TABLE IF NOT EXISTS purchase_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  po_number TEXT UNIQUE NOT NULL,
  supplier_id INTEGER NOT NULL,
  order_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  items_json TEXT NOT NULL,
  total_aed REAL NOT NULL,
  tax_aed REAL NOT NULL,
  status TEXT DEFAULT 'pending',
  estimated_delivery DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(supplier_id) REFERENCES suppliers(id)
);

-- Deliveries Table (NEW)
CREATE TABLE IF NOT EXISTS deliveries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  po_id INTEGER NOT NULL,
  status TEXT DEFAULT 'pending',
  estimated_eta DATETIME,
  actual_delivery_date DATETIME,
  driver_name TEXT,
  location TEXT,
  photos_json TEXT,
  notes TEXT,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(po_id) REFERENCES purchase_orders(id)
);

-- Orders Table (Existing - for customer orders)
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  po_number TEXT UNIQUE NOT NULL,
  items_json TEXT NOT NULL,
  subtotal REAL NOT NULL,
  tax REAL NOT NULL,
  total REAL NOT NULL,
  status TEXT DEFAULT 'pending',
  order_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Inventory History (NEW - Track stock changes)
CREATE TABLE IF NOT EXISTS inventory_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  quantity_before INTEGER,
  quantity_after INTEGER,
  action TEXT,
  action_date DATETIME DEFAULT CURRENT_TIMESTAMP,
  notes TEXT,
  FOREIGN KEY(product_id) REFERENCES products(id)
);

-- WhatsApp Logs (NEW - Track all WhatsApp messages)
CREATE TABLE IF NOT EXISTS whatsapp_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phone TEXT NOT NULL,
  message TEXT,
  direction TEXT,
  message_type TEXT,
  po_number TEXT,
  timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Inventory Alerts (NEW)
CREATE TABLE IF NOT EXISTS inventory_alerts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER NOT NULL,
  alert_type TEXT,
  alert_message TEXT,
  is_resolved INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(product_id) REFERENCES products(id)
);
```

---

### STEP 5: Create Database Wrapper (database.js)

**File: backend/db/database.js**

```javascript
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

class Database {
  constructor() {
    const dbPath = path.join(__dirname, 'grocery_store.db');
    this.db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('Database connection error:', err);
      } else {
        console.log('✅ Connected to SQLite database');
        this.initializeDatabase();
      }
    });
  }

  initializeDatabase() {
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf-8');
    
    this.db.exec(schema, (err) => {
      if (err) {
        console.error('Schema initialization error:', err);
      } else {
        console.log('✅ Database schema initialized');
      }
    });
  }

  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ id: this.lastID, changes: this.changes });
        }
      });
    });
  }

  get(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row);
        }
      });
    });
  }

  all(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
        }
      });
    });
  }

  close() {
    return new Promise((resolve, reject) => {
      this.db.close((err) => {
        if (err) {
          reject(err);
        } else {
          console.log('✅ Database connection closed');
          resolve();
        }
      });
    });
  }
}

module.exports = new Database();
```

---

### STEP 6: Create WhatsApp Service

**File: backend/services/whatsappService.js**

```javascript
const axios = require('axios');
const db = require('../db/database');

class WhatsAppService {
  constructor() {
    this.accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
    this.phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
    this.apiUrl = 'https://graph.instagram.com/v18.0';
  }

  async sendMessage(recipientPhone, message, type = 'text') {
    try {
      const payload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: recipientPhone,
        type: type,
        text: { body: message }
      };

      const response = await axios.post(
        `${this.apiUrl}/${this.phoneNumberId}/messages`,
        payload,
        {
          headers: {
            'Authorization': `Bearer ${this.accessToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      // Log to database
      await db.run(
        `INSERT INTO whatsapp_logs (phone, message, direction, message_type) 
         VALUES (?, ?, ?, ?)`,
        [recipientPhone, message, 'outbound', type]
      );

      return response.data;
    } catch (error) {
      console.error('❌ WhatsApp send error:', error);
      throw error;
    }
  }

  async sendPO(supplierPhone, poData) {
    const message = `
📦 *New Purchase Order*
PO #${poData.po_number}
━━━━━━━━━━━━━━━━
${poData.items.map(item => `• ${item.name} x${item.quantity}`).join('\n')}
━━━━━━━━━━━━━━━━
Total: AED ${poData.total.toFixed(2)}
ETA: ${poData.eta || 'To confirm'}

Please confirm with ✅ CONFIRM or ❌ DECLINE
    `;

    return this.sendMessage(supplierPhone, message);
  }

  async sendDeliveryUpdate(recipientPhone, deliveryData) {
    const statuses = {
      pending: '⏳ Pending Confirmation',
      confirmed: '✅ Order Confirmed',
      shipped: '🚚 On the Way',
      in_transit: '📍 In Transit',
      delivered: '✨ Delivered'
    };

    const message = `
📦 *Delivery Update*
PO #${deliveryData.po_number}
Status: ${statuses[deliveryData.status] || deliveryData.status}
${deliveryData.eta ? `ETA: ${deliveryData.eta}` : ''}
${deliveryData.location ? `Location: ${deliveryData.location}` : ''}
    `;

    return this.sendMessage(recipientPhone, message);
  }

  async logInboundMessage(senderPhone, message, poNumber = null) {
    await db.run(
      `INSERT INTO whatsapp_logs (phone, message, direction, message_type, po_number) 
       VALUES (?, ?, ?, ?, ?)`,
      [senderPhone, message, 'inbound', 'text', poNumber]
    );
  }
}

module.exports = new WhatsAppService();
```

---

### STEP 7: Create Express Server (backend/server.js)

```javascript
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// WhatsApp Webhook Verification
app.get('/webhook', (req, res) => {
  const token = process.env.WEBHOOK_TOKEN || 'your_token_here';
  const mode = req.query['hub.mode'];
  const challenge = req.query['hub.challenge'];
  const verify_token = req.query['hub.verify_token'];

  if (mode && verify_token === token) {
    res.status(200).send(challenge);
  } else {
    res.status(403).send('Invalid token');
  }
});

// WhatsApp Webhook - Receive Messages
app.post('/webhook', async (req, res) => {
  const body = req.body;

  if (body.object) {
    body.entry.forEach(async (entry) => {
      const changes = entry.changes[0];
      const value = changes.value;

      if (value.messages && value.messages.length > 0) {
        const message = value.messages[0];
        const senderPhone = message.from;
        const messageText = message.text?.body;

        console.log(`📨 Message from ${senderPhone}: ${messageText}`);

        // Handle incoming messages
        // - Parse PO confirmations
        // - Extract delivery status updates
        // - Log in WhatsApp database

        await require('./services/whatsappService').logInboundMessage(
          senderPhone,
          messageText
        );
      }
    });

    res.status(200).send('EVENT_RECEIVED');
  } else {
    res.status(404).send('Invalid webhook');
  }
});

// Routes
app.use('/api/suppliers', require('./routes/suppliers'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/deliveries', require('./routes/deliveries'));
app.use('/api/whatsapp', require('./routes/whatsapp'));

// Error handling
app.use((err, req, res, next) => {
  console.error('❌ Server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
  console.log(`🚀 Backend server running on port ${PORT}`);
});
```

---

### STEP 8: Create Suppliers Route

**File: backend/routes/suppliers.js**

```javascript
const express = require('express');
const router = express.Router();
const db = require('../db/database');

// Get all suppliers
router.get('/', async (req, res) => {
  try {
    const suppliers = await db.all('SELECT * FROM suppliers');
    res.json(suppliers);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add new supplier
router.post('/', async (req, res) => {
  try {
    const { name, phone, whatsapp_number, email } = req.body;
    
    const result = await db.run(
      `INSERT INTO suppliers (name, phone, whatsapp_number, email) 
       VALUES (?, ?, ?, ?)`,
      [name, phone, whatsapp_number, email]
    );

    res.json({ 
      id: result.id, 
      message: '✅ Supplier added successfully' 
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update supplier
router.put('/:id', async (req, res) => {
  try {
    const { name, phone, whatsapp_number, email } = req.body;
    
    await db.run(
      `UPDATE suppliers SET name=?, phone=?, whatsapp_number=?, email=? 
       WHERE id=?`,
      [name, phone, whatsapp_number, email, req.params.id]
    );

    res.json({ message: '✅ Supplier updated' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete supplier
router.delete('/:id', async (req, res) => {
  try {
    await db.run('DELETE FROM suppliers WHERE id=?', [req.params.id]);
    res.json({ message: '✅ Supplier deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
```

---

### STEP 9: Create Orders Route (PO Automation)

**File: backend/routes/orders.js**

```javascript
const express = require('express');
const router = express.Router();
const db = require('../db/database');
const whatsappService = require('../services/whatsappService');

// Create new PO (Purchase Order)
router.post('/create-po', async (req, res) => {
  try {
    const { supplier_id, items, total_aed, tax_aed, estimated_delivery } = req.body;

    // Generate PO number
    const poNumber = `PO-${Date.now()}`;

    const result = await db.run(
      `INSERT INTO purchase_orders 
       (po_number, supplier_id, items_json, total_aed, tax_aed, estimated_delivery) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [poNumber, supplier_id, JSON.stringify(items), total_aed, tax_aed, estimated_delivery]
    );

    // Get supplier WhatsApp number
    const supplier = await db.get(
      'SELECT whatsapp_number FROM suppliers WHERE id=?',
      [supplier_id]
    );

    // Send PO via WhatsApp
    if (supplier) {
      await whatsappService.sendPO(supplier.whatsapp_number, {
        po_number: poNumber,
        items,
        total: total_aed,
        eta: estimated_delivery
      });
    }

    res.json({ 
      po_number: poNumber,
      id: result.id,
      message: '✅ PO created and sent via WhatsApp' 
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get PO status
router.get('/:po_number', async (req, res) => {
  try {
    const po = await db.get(
      'SELECT * FROM purchase_orders WHERE po_number=?',
      [req.params.po_number]
    );

    if (!po) {
      return res.status(404).json({ error: 'PO not found' });
    }

    res.json(po);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update PO status
router.put('/:po_number/status', async (req, res) => {
  try {
    const { status } = req.body;

    await db.run(
      'UPDATE purchase_orders SET status=? WHERE po_number=?',
      [status, req.params.po_number]
    );

    res.json({ message: `✅ PO status updated to ${status}` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
```

---

## 📦 PACKAGING AS .EXE

### Step 1: Update package.json

```json
{
  "name": "grocery-store-app",
  "version": "1.0.0",
  "description": "Grocery Store Management with WhatsApp Integration",
  "main": "main.js",
  "homepage": "./",
  "homepage": "file:///",
  "build": {
    "appId": "com.grocerystore.app",
    "productName": "Grocery Store Manager",
    "files": [
      "src/**/*",
      "backend/**/*",
      "main.js",
      "preload.js",
      "package.json"
    ],
    "win": {
      "target": ["nsis", "portable"],
      "icon": "assets/icon.ico"
    },
    "nsis": {
      "oneClick": false,
      "allowToChangeInstallationDirectory": true,
      "createDesktopShortcut": true,
      "createStartMenuShortcut": true
    }
  },
  "scripts": {
    "start": "electron .",
    "build": "electron-builder"
  }
}
```

### Step 2: Build .EXE

```bash
npm run build
```

This creates:
- `Grocery Store Manager Setup 1.0.0.exe` (Installer)
- `Grocery Store Manager 1.0.0.exe` (Portable)

---

## 🎯 NEXT IMMEDIATE STEPS

1. **Decide on framework**: Electron (recommended)
2. **Create folder structure** as shown above
3. **Copy your existing files** to `src/` folder
4. **Install dependencies**
5. **Create database schema**
6. **Set up WhatsApp Business API** credentials
7. **Start backend server**
8. **Test in Electron**

---

## 🆘 TROUBLESHOOTING

### SQLite3 Installation Issues
```bash
npm install --build-from-source
# OR use pre-built binaries
npm install sqlite --save
```

### WhatsApp API Integration Fails
- Verify access token
- Check phone number format (+971XXXXXXXXX)
- Ensure webhook URL is publicly accessible

### Electron Won't Start
```bash
npm install electron --force
npm start
```

---

## 📞 KEY ENDPOINTS (After Setup)

| Method | Endpoint | Purpose |
|--------|----------|---------|
| POST | `/api/suppliers` | Add supplier |
| GET | `/api/suppliers` | List all suppliers |
| POST | `/api/orders/create-po` | Create purchase order |
| GET | `/api/orders/:po_number` | Get PO status |
| PUT | `/api/orders/:po_number/status` | Update PO status |
| GET | `/webhook` | WhatsApp webhook verification |
| POST | `/webhook` | Receive WhatsApp messages |

---

**Ready to start building? Let me know which step you want to begin with!**
