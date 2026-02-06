// ===== UTILITY FUNCTIONS =====

// Format price in AED currency
function formatAED(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'AED',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
}

// Alternative simple AED formatter
function aed(amount) {
  return `AED ${parseFloat(amount).toFixed(2)}`;
}

// Calculate tax (5% TAX in UAE)
function calculateTax(amount) {
  return amount * 0.05;
}

// Generate Tax Report PDF
function generateTaxReportPDF() {
  const orders = JSON.parse(localStorage.getItem('orders')) || [];
  const inventory = JSON.parse(localStorage.getItem('inventory')) || [];
  const currentUser = JSON.parse(localStorage.getItem('currentUser')) || {};
  
  if (orders.length === 0) {
    alert('No orders found for tax report');
    return;
  }

  const totalRevenue = orders.reduce((sum, order) => sum + (order.total || 0), 0);
  const taxAmount = calculateTax(totalRevenue);
  const netAmount = totalRevenue - taxAmount;
  
  const date = new Date();
  const reportDate = date.toLocaleDateString('en-US');
  
  // Create PDF content as HTML
  const content = `
<!DOCTYPE html>
<html>
<head>
  <title>Tax Report</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 40px; background: #f5f5f5; }
    .container { background: white; padding: 40px; border-radius: 8px; max-width: 900px; margin: 0 auto; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
    h1 { color: #6a11cb; text-align: center; border-bottom: 3px solid #6a11cb; padding-bottom: 15px; }
    .report-header { margin-bottom: 30px; }
    .report-header p { margin: 5px 0; }
    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    th { background: #6a11cb; color: white; padding: 12px; text-align: left; }
    td { padding: 10px; border-bottom: 1px solid #eee; }
    tr:nth-child(even) { background: #f9f9f9; }
    .summary { background: #f0f0f0; margin-top: 30px; padding: 20px; border-radius: 5px; }
    .summary-row { display: flex; justify-content: space-between; padding: 8px 0; font-size: 16px; }
    .summary-row.total { font-weight: bold; font-size: 18px; border-top: 2px solid #333; padding-top: 15px; }
    .footer { text-align: center; margin-top: 40px; color: #666; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <h1>📊 TAX REPORT - UAE</h1>
    
    <div class="report-header">
      <p><strong>Report Date:</strong> ${reportDate}</p>
      <p><strong>User:</strong> ${currentUser.name || 'Unknown'}</p>
      <p><strong>Email:</strong> ${currentUser.email || 'N/A'}</p>
      <p><strong>Total Orders:</strong> ${orders.length}</p>
    </div>

    <h2>Order Summary</h2>
    <table>
      <thead>
        <tr>
          <th>PO Number</th>
          <th>Order Date</th>
          <th>Item Count</th>
          <th>Amount (AED)</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        ${orders.map(order => `
          <tr>
            <td>${order.poNumber || 'N/A'}</td>
            <td>${new Date(order.orderDate).toLocaleDateString()}</td>
            <td>${order.items.length}</td>
            <td>${formatAED(order.total)}</td>
            <td>${order.status || 'Pending'}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <div class="summary">
      <div class="summary-row">
        <span>Total Revenue (Gross):</span>
        <strong>${formatAED(totalRevenue)}</strong>
      </div>
      <div class="summary-row">
        <span>Tax (5% UAE VAT):</span>
        <strong>${formatAED(taxAmount)}</strong>
      </div>
      <div class="summary-row total">
        <span>Net Amount (After Tax):</span>
        <strong>${formatAED(netAmount)}</strong>
      </div>
    </div>

    <div class="footer">
      <p>Generated on ${date.toLocaleString()}</p>
      <p>This is a system-generated report. All amounts in AED.</p>
    </div>
  </div>
</body>
</html>
  `;

  // Create and download PDF-like HTML file
  const blob = new Blob([content], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `tax-report-${date.toISOString().split('T')[0]}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  showToast('📊 Tax Report Generated', 'success');
}

// Refresh page data from localStorage (for real-time updates)
function refreshPageData() {
  if (window.location.pathname.includes('inventory.html')) {
    loadInventoryData();
  }
  if (window.location.pathname.includes('orders.html')) {
    loadOrdersData();
  }
  if (window.location.pathname.includes('admin.html')) {
    loadDashboard();
  }
}

// Show toast notification
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed;
    bottom: 20px;
    right: 20px;
    background: ${type === 'success' ? '#2e7d32' : type === 'error' ? '#d32f2f' : '#1976d2'};
    color: white;
    padding: 15px 20px;
    border-radius: 4px;
    z-index: 9999;
    animation: slideIn 0.3s ease;
  `;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}


// Auth helpers for pages that require a signed-in user
function requireAuth(redirectTo = 'sign in.html') {
  const user = JSON.parse(localStorage.getItem('currentUser'));
  if (!user) {
    window.location.href = redirectTo;
    return null;
  }
  return user;
}

function applyUserInfo(user) {
  if (!user) return;
  const nameEl = document.getElementById('userName');
  if (nameEl) nameEl.textContent = user.name || 'User';
  const emailEl = document.getElementById('userEmail');
  if (emailEl) emailEl.textContent = user.email || 'user@example.com';
  const avatarEl = document.getElementById('userAvatar');
  if (avatarEl) avatarEl.textContent = (user.name || 'U').charAt(0).toUpperCase();
}

function initAuthenticatedPage() {
  const user = requireAuth();
  applyUserInfo(user);

  const toggle = document.getElementById('toggleSidebar');
  if (toggle && !toggle.dataset.bound) {
    toggle.addEventListener('click', () => {
      document.querySelector('.sidebar')?.classList.toggle('collapsed');
    });
    toggle.dataset.bound = 'true';
  }

  return user;
}

// Original auth functions
const signUpBtn = document.getElementById("signUp");
const signInBtn = document.getElementById("signIn");
const container = document.getElementById("container");

if (signUpBtn) {
  signUpBtn.addEventListener("click", () => {
    container.classList.add("active");
  });
}

if (signInBtn) {
  signInBtn.addEventListener("click", () => {
    container.classList.remove("active");
  });
}