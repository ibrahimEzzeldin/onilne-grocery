# Quick Start Code Snippets - Ready to Use
## Copy & Paste Functions for Your Windows App

---

## 1️⃣ ELECTRON MAIN PROCESS TEMPLATE

### File: `main.js`

```javascript
const { app, BrowserWindow, Menu, ipcMain, dialog, Notification } = require('electron');
const path = require('path');
const Database = require('./backend/db/database');

let mainWindow;

// Create Application Window
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1000,
    minHeight: 700,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false
    },
    icon: path.join(__dirname, 'assets/icon.ico')
  });

  // Load application
  mainWindow.loadFile(path.join(__dirname, 'src/index.html'));

  // Create application menu
  createMenu();

  // Open DevTools in development
  if (process.env.NODE_ENV === 'development') {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// Application Menu
function createMenu() {
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Exit',
          accelerator: 'CmdOrCtrl+Q',
          click: () => {
            app.quit();
          }
        }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' }
      ]
    }
  ];

  const menu = Menu.buildFromTemplate(template);
  Menu.setApplicationMenu(menu);
}

// App Event Listeners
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

// IPC Handlers - Database Operations
ipcMain.handle('db:query', async (event, { sql, params }) => {
  try {
    const result = await Database.all(sql, params || []);
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

ipcMain.handle('db:run', async (event, { sql, params }) => {
  try {
    const result = await Database.run(sql, params || []);
    return { success: true, data: result };
  } catch (error) {
    return { success: false, error: error.message };
  }
});

// IPC Handlers - Notifications
ipcMain.handle('notify', (event, { title, body }) => {
  if (!Notification.isSupported()) return;

  const notification = new Notification({
    title,
    body,
    icon: path.join(__dirname, 'assets/icon.png')
  });

  notification.show();
});

// IPC Handlers - WhatsApp
ipcMain.handle('whatsapp:send-po', async (event, { supplierPhone, poNumber, items, total }) => {
  try {
    // Call backend service
    const response = await fetch('http://localhost:3001/api/whatsapp/send-po', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ supplierPhone, poNumber, items, total })
    });
    
    return await response.json();
  } catch (error) {
    return { success: false, error: error.message };
  }
});

console.log('✅ Electron app initialized');
```

---

## 2️⃣ PRELOAD BRIDGE (Secure IPC)

### File: `preload.js`

```javascript
const { contextBridge, ipcRenderer } = require('electron');

// Expose safe IPC methods to renderer
contextBridge.exposeInMainWorld('electronAPI', {
  // Database
  queryDatabase: (sql, params) => 
    ipcRenderer.invoke('db:query', { sql, params }),
  
  runQuery: (sql, params) => 
    ipcRenderer.invoke('db:run', { sql, params }),

  // Notifications
  showNotification: (title, body) => 
    ipcRenderer.invoke('notify', { title, body }),

  // WhatsApp
  sendPO: (supplierPhone, poNumber, items, total) => 
    ipcRenderer.invoke('whatsapp:send-po', { supplierPhone, poNumber, items, total }),

  // File Operations
  selectFolder: () => 
    ipcRenderer.invoke('dialog:openDirectory'),

  // App Info
  getAppVersion: () => ipcRenderer.invoke('app:getVersion')
});

console.log('✅ Preload script loaded - IPC bridge ready');
```

---

## 3️⃣ UPDATED FUNCTIONS.JS FOR WINDOWS APP

### File: `src/functions.js` (Updated)

```javascript
// ===== WINDOWS APP SPECIFIC FUNCTIONS =====

// Database query function (uses Electron IPC)
async function queryDB(sql, params = []) {
  if (window.electronAPI) {
    // Running in Electron
    const result = await window.electronAPI.queryDatabase(sql, params);
    if (result.success) {
      return result.data;
    } else {
      throw new Error(result.error);
    }
  } else {
    // Fallback to localStorage (web version)
    console.warn('⚠️ Not in Electron environment');
    return [];
  }
}

// Execute database command
async function executeDB(sql, params = []) {
  if (window.electronAPI) {
    return await window.electronAPI.runQuery(sql, params);
  }
}

// Load Inventory from SQLite
async function loadInventoryFromDB() {
  try {
    const products = await queryDB('SELECT * FROM products');
    
    const tableBody = document.querySelector('#inventoryTable tbody');
    tableBody.innerHTML = '';

    products.forEach(product => {
      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${product.name}</td>
        <td>${product.category || 'N/A'}</td>
        <td>${product.quantity}</td>
        <td>${formatAED(product.price_aed)}</td>
        <td>${product.reorder_point}</td>
        <td>
          <button onclick="editProduct(${product.id})">Edit</button>
          <button onclick="deleteProduct(${product.id})">Delete</button>
        </td>
      `;
      tableBody.appendChild(row);
    });

    showToast(`✅ Loaded ${products.length} products`, 'success');
  } catch (error) {
    showToast(`❌ Error: ${error.message}`, 'error');
  }
}

// Add product to inventory
async function addProductToDB(name, category, price, quantity, reorderPoint) {
  try {
    const sql = `
      INSERT INTO products (name, category, price_aed, quantity, reorder_point)
      VALUES (?, ?, ?, ?, ?)
    `;
    
    const result = await executeDB(sql, [name, category, price, quantity, reorderPoint]);
    
    showToast(`✅ Product added: ${name}`, 'success');
    loadInventoryFromDB(); // Refresh table
    
    // Check for low stock
    checkLowStock();
  } catch (error) {
    showToast(`❌ Error adding product: ${error.message}`, 'error');
  }
}

// Check for low stock and alert supplier
async function checkLowStock() {
  try {
    const products = await queryDB(
      'SELECT id, name, quantity, reorder_point FROM products WHERE quantity < reorder_point'
    );

    for (const product of products) {
      showToast(`⚠️ Low stock: ${product.name} (${product.quantity} units)`, 'warning');
      
      // Optionally auto-create PO
      const autoCreatePO = confirm(`Create Purchase Order for ${product.name}?`);
      if (autoCreatePO) {
        createAutoPO(product.id);
      }
    }
  } catch (error) {
    console.error('❌ Check low stock error:', error);
  }
}

// Create automatic Purchase Order
async function createAutoPO(productId) {
  try {
    const product = await queryDB('SELECT * FROM products WHERE id = ?', [productId]);
    
    if (product.length === 0) {
      throw new Error('Product not found');
    }

    const prod = product[0];
    const quantityNeeded = (prod.reorder_point * 2) - prod.quantity;

    const poSQL = `
      INSERT INTO purchase_orders 
      (po_number, supplier_id, items_json, total_aed, tax_aed, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `;

    const poNumber = `PO-${Date.now()}-${prod.id}`;
    const subtotal = quantityNeeded * prod.price_aed;
    const tax = calculateTax(subtotal);

    const result = await executeDB(poSQL, [
      poNumber,
      1, // Default supplier ID
      JSON.stringify([{ id: prod.id, name: prod.name, qty: quantityNeeded }]),
      subtotal,
      tax,
      'pending'
    ]);

    showToast(`✅ PO created: ${poNumber}`, 'success');
    return poNumber;
  } catch (error) {
    showToast(`❌ Error creating PO: ${error.message}`, 'error');
  }
}

// Load Suppliers
async function loadSuppliersFromDB() {
  try {
    const suppliers = await queryDB('SELECT * FROM suppliers');
    
    const dropdown = document.querySelector('#supplierSelect');
    if (dropdown) {
      dropdown.innerHTML = '';
      suppliers.forEach(supplier => {
        const option = document.createElement('option');
        option.value = supplier.id;
        option.textContent = `${supplier.name} (${supplier.whatsapp_number})`;
        dropdown.appendChild(option);
      });
    }

    showToast(`✅ Loaded ${suppliers.length} suppliers`, 'success');
  } catch (error) {
    showToast(`❌ Error loading suppliers: ${error.message}`, 'error');
  }
}

// Send PO via WhatsApp
async function sendPOviaWhatsApp(poNumber) {
  try {
    // Get PO details from database
    const po = await queryDB(
      'SELECT * FROM purchase_orders WHERE po_number = ?',
      [poNumber]
    );

    if (po.length === 0) {
      throw new Error('PO not found');
    }

    const poData = po[0];

    // Get supplier details
    const supplier = await queryDB(
      'SELECT * FROM suppliers WHERE id = ?',
      [poData.supplier_id]
    );

    if (supplier.length === 0) {
      throw new Error('Supplier not found');
    }

    const supplierData = supplier[0];

    // Send via Electron/backend
    if (window.electronAPI) {
      const result = await window.electronAPI.sendPO(
        supplierData.whatsapp_number,
        poNumber,
        JSON.parse(poData.items_json),
        poData.total_aed
      );

      if (result.success) {
        showToast(`✅ PO sent to ${supplierData.name} via WhatsApp`, 'success');
        
        // Update status
        await executeDB(
          'UPDATE purchase_orders SET status = ? WHERE po_number = ?',
          ['sent', poNumber]
        );
      } else {
        throw new Error(result.error);
      }
    }
  } catch (error) {
    showToast(`❌ Error sending PO: ${error.message}`, 'error');
  }
}

// Get Delivery Status
async function getDeliveryStatus(poNumber) {
  try {
    const delivery = await queryDB(
      'SELECT * FROM deliveries WHERE po_id = (SELECT id FROM purchase_orders WHERE po_number = ?)',
      [poNumber]
    );

    if (delivery.length === 0) {
      return 'No delivery info yet';
    }

    const del = delivery[0];
    return `
      Status: ${del.status}
      Driver: ${del.driver_name || 'Not assigned'}
      Location: ${del.location || 'Unknown'}
      ETA: ${del.estimated_eta || 'TBD'}
    `;
  } catch (error) {
    console.error('❌ Get delivery status error:', error);
    return 'Error fetching status';
  }
}

// Format AED currency
function formatAED(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'AED',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
}

// Calculate tax (5%)
function calculateTax(amount) {
  return amount * 0.05;
}

// Show Toast Notification
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  
  toast.style.cssText = `
    position: fixed;
    bottom: 20px;
    right: 20px;
    padding: 15px 20px;
    border-radius: 8px;
    color: white;
    z-index: 9999;
    animation: slideIn 0.3s ease;
    ${type === 'success' ? 'background: #2e7d32;' : ''}
    ${type === 'error' ? 'background: #d32f2f;' : ''}
    ${type === 'warning' ? 'background: #f57f17;' : ''}
    ${type === 'info' ? 'background: #1976d2;' : ''}
  `;
  
  document.body.appendChild(toast);
  
  setTimeout(() => {
    toast.remove();
  }, 3000);
}

// Initialize app
async function initializeApp() {
  console.log('🚀 Initializing Windows App');
  
  // Load all data
  await loadInventoryFromDB();
  await loadSuppliersFromDB();
  await checkLowStock();
  
  console.log('✅ App initialized');
}

// Run on page load
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeApp);
} else {
  initializeApp();
}
```

---

## 4️⃣ EXPRESS SERVER WITH WHATSAPP

### File: `backend/server.js` (Complete)

```javascript
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const axios = require('axios');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(bodyParser.json());

// ===== WHATSAPP WEBHOOK =====

// Webhook verification
app.get('/webhook', (req, res) => {
  const token = process.env.WEBHOOK_VERIFY_TOKEN || 'your_token_here';
  const mode = req.query['hub.mode'];
  const challenge = req.query['hub.challenge'];
  const verifyToken = req.query['hub.verify_token'];

  if (mode && verifyToken === token) {
    console.log('✅ Webhook verified');
    res.status(200).send(challenge);
  } else {
    res.status(403).send('Verification token mismatch');
  }
});

// Receive messages
app.post('/webhook', (req, res) => {
  const body = req.body;

  if (body.object) {
    body.entry.forEach(entry => {
      const changes = entry.changes[0];
      const value = changes.value;

      if (value.messages) {
        value.messages.forEach(message => {
          console.log(`📨 Message from ${message.from}: ${message.text.body}`);
          
          // Process incoming message
          processIncomingMessage(message);
        });
      }

      if (value.statuses) {
        // Handle delivery confirmations
        value.statuses.forEach(status => {
          console.log(`📤 Delivery status: ${status.status}`);
        });
      }
    });

    res.status(200).send('EVENT_RECEIVED');
  } else {
    res.status(404).send('Invalid webhook');
  }
});

// ===== MESSAGE SENDING API =====

// Send PO message
app.post('/api/whatsapp/send-po', async (req, res) => {
  try {
    const { supplierPhone, poNumber, items, total } = req.body;

    const message = `
📦 *NEW PURCHASE ORDER*

*PO Number:* ${poNumber}
*Date:* ${new Date().toLocaleDateString()}

*ITEMS:*
${items.map(item => `• ${item.name} x${item.qty}`).join('\n')}

*TOTAL:* AED ${total.toFixed(2)} (incl. 5% VAT)

Please confirm with:
✅ /confirm ${poNumber}
❌ /decline ${poNumber}
    `;

    const response = await sendWhatsAppMessage(supplierPhone, message);
    
    res.json({ 
      success: true, 
      message: 'PO sent successfully',
      whatsappResponse: response.data 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Send delivery update
app.post('/api/whatsapp/send-update', async (req, res) => {
  try {
    const { phone, poNumber, status, location, eta } = req.body;

    const statusEmojis = {
      pending: '⏳',
      confirmed: '✅',
      shipped: '🚚',
      in_transit: '📍',
      delivered: '✨'
    };

    const message = `
${statusEmojis[status]} *Delivery Update*

PO: ${poNumber}
Status: ${status.toUpperCase()}
${location ? `Location: ${location}` : ''}
${eta ? `ETA: ${eta}` : ''}
    `;

    const response = await sendWhatsAppMessage(phone, message);
    
    res.json({ 
      success: true, 
      message: 'Update sent successfully' 
    });
  } catch (error) {
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// ===== HELPER FUNCTIONS =====

async function sendWhatsAppMessage(phone, message) {
  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: phone,
    type: 'text',
    text: { body: message }
  };

  return axios.post(
    `https://graph.instagram.com/v18.0/${process.env.WHATSAPP_PHONE_ID}/messages`,
    payload,
    {
      headers: {
        'Authorization': `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}`,
        'Content-Type': 'application/json'
      }
    }
  );
}

function processIncomingMessage(message) {
  const text = message.text.body.toLowerCase();
  const from = message.from;

  if (text.includes('/confirm')) {
    // Handle confirmation
    console.log(`✅ Order confirmed by ${from}`);
  } else if (text.includes('/decline')) {
    // Handle decline
    console.log(`❌ Order declined by ${from}`);
  } else if (text.includes('delivered')) {
    // Handle delivery
    console.log(`✨ Delivery confirmed by ${from}`);
  }
}

// ===== START SERVER =====

app.listen(PORT, () => {
  console.log(`🚀 WhatsApp integration server running on port ${PORT}`);
  console.log(`📞 Webhook URL: http://localhost:${PORT}/webhook`);
});
```

---

## 5️⃣ INVENTORY PAGE HTML UPDATES

### Add to your `inventory.html`

```html
<!-- Add this button section in your inventory page -->
<div class="action-buttons" style="margin: 20px 0; display: flex; gap: 10px;">
  <button onclick="loadInventoryFromDB()" style="padding: 10px 20px; background: #6a11cb; color: white; border: none; border-radius: 5px; cursor: pointer;">
    🔄 Refresh Inventory
  </button>
  
  <button onclick="checkLowStock()" style="padding: 10px 20px; background: #f57f17; color: white; border: none; border-radius: 5px; cursor: pointer;">
    ⚠️ Check Low Stock
  </button>
  
  <button onclick="document.getElementById('supplierModal').style.display='block'" style="padding: 10px 20px; background: #2e7d32; color: white; border: none; border-radius: 5px; cursor: pointer;">
    ➕ Add Supplier
  </button>
</div>

<!-- Supplier Modal -->
<div id="supplierModal" style="display:none; position:fixed; top:0; left:0; width:100%; height:100%; background:rgba(0,0,0,0.5); z-index:999;">
  <div style="background:white; margin:50px auto; padding:20px; width:90%; max-width:400px; border-radius:10px;">
    <h2>Add New Supplier</h2>
    <input id="supplierName" placeholder="Supplier Name" style="width:100%; padding:10px; margin:10px 0; border:1px solid #ddd; border-radius:5px;">
    <input id="supplierPhone" placeholder="Phone (0501234567)" style="width:100%; padding:10px; margin:10px 0; border:1px solid #ddd; border-radius:5px;">
    <input id="supplierWhatsapp" placeholder="WhatsApp Number (+971501234567)" style="width:100%; padding:10px; margin:10px 0; border:1px solid #ddd; border-radius:5px;">
    <button onclick="addSupplierToDB()" style="width:100%; padding:10px; background:#6a11cb; color:white; border:none; border-radius:5px; cursor:pointer;">
      Add Supplier
    </button>
    <button onclick="document.getElementById('supplierModal').style.display='none'" style="width:100%; padding:10px; margin-top:10px; background:#ccc; border:none; border-radius:5px; cursor:pointer;">
      Close
    </button>
  </div>
</div>
```

---

## 6️⃣ PACKAGE.JSON TEMPLATE

### File: `package.json`

```json
{
  "name": "grocery-store-windows-app",
  "version": "1.0.0",
  "description": "Grocery Store Management with WhatsApp Automation",
  "main": "main.js",
  "author": "Your Name",
  "license": "MIT",
  "scripts": {
    "start": "electron .",
    "build": "electron-builder",
    "build-win": "electron-builder --win",
    "dev": "electron . --dev"
  },
  "build": {
    "appId": "com.grocerystore.app",
    "productName": "Grocery Store Manager",
    "files": [
      "main.js",
      "preload.js",
      "src/**/*",
      "assets/**/*",
      "backend/**/*",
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
      "createStartMenuShortcut": true,
      "shortcutName": "Grocery Store Manager"
    }
  },
  "devDependencies": {
    "electron": "^latest",
    "electron-builder": "^latest"
  },
  "dependencies": {
    "sqlite3": "^5.1.6",
    "express": "^4.18.2",
    "axios": "^1.4.0",
    "cors": "^2.8.5",
    "body-parser": "^1.20.2",
    "dotenv": "^16.3.1"
  }
}
```

---

## 🚀 QUICK SETUP COMMANDS

```bash
# 1. Create project folder
mkdir grocery-app-windows
cd grocery-app-windows

# 2. Initialize npm
npm init -y

# 3. Install Electron
npm install electron --save-dev
npm install electron-builder --save-dev

# 4. Install dependencies
npm install sqlite3 express axios cors body-parser dotenv

# 5. Copy your HTML files to src/
mkdir src
cp ../Grocery\ store/*.html src/
cp ../Grocery\ store/style.css src/
cp ../Grocery\ store/functions.js src/

# 6. Create backend folder
mkdir backend

# 7. Start development
npm start
```

---

## ✨ TEST YOUR APP

```javascript
// Open DevTools and test in console:

// Test database
await window.electronAPI.queryDatabase('SELECT * FROM products', [])

// Test notification
await window.electronAPI.showNotification('Test', 'App working!')

// Test send PO
await window.electronAPI.sendPO('+971501234567', 'PO-123', [{name:'Milk', qty:50}], 625)
```

---

**Ready to build? Copy these snippets and start implementing! 🚀**
