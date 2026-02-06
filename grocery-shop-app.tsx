import React, { useState } from 'react';
import { ShoppingCart, Package, Bell, DollarSign, CheckCircle, XCircle, Plus, Edit2, Trash2, MessageSquare } from 'lucide-react';

const GroceryShopApp = () => {
  const [currentView, setCurrentView] = useState('admin');
  const [inventory, setInventory] = useState([
    { id: 1, name: 'Fresh Tomatoes', price: 3.99, stock: 50, unit: 'kg' },
    { id: 2, name: 'Organic Apples', price: 5.49, stock: 30, unit: 'kg' },
    { id: 3, name: 'White Bread', price: 2.99, stock: 20, unit: 'loaf' },
    { id: 4, name: 'Fresh Milk', price: 4.29, stock: 25, unit: 'liter' },
  ]);
  
  const [orders, setOrders] = useState([
    { 
      id: 1, 
      customer: 'Ahmed Ali', 
      phone: '+971501234567',
      items: [
        { productId: 1, quantity: 2 },
        { productId: 3, quantity: 1 }
      ],
      status: 'pending',
      total: 10.97,
      timestamp: new Date().toISOString()
    }
  ]);

  const [editingItem, setEditingItem] = useState(null);
  const [newItem, setNewItem] = useState({ name: '', price: '', stock: '', unit: 'kg' });
  const [showAddForm, setShowAddForm] = useState(false);

  // Add new item to inventory
  const handleAddItem = () => {
    if (newItem.name && newItem.price && newItem.stock) {
      setInventory([...inventory, {
        id: Date.now(),
        name: newItem.name,
        price: parseFloat(newItem.price),
        stock: parseInt(newItem.stock),
        unit: newItem.unit
      }]);
      setNewItem({ name: '', price: '', stock: '', unit: 'kg' });
      setShowAddForm(false);
    }
  };

  // Update existing item
  const handleUpdateItem = (id) => {
    setInventory(inventory.map(item => 
      item.id === id ? editingItem : item
    ));
    setEditingItem(null);
  };

  // Delete item
  const handleDeleteItem = (id) => {
    setInventory(inventory.filter(item => item.id !== id));
  };

  // Check availability for order
  const checkAvailability = (order) => {
    return order.items.every(item => {
      const product = inventory.find(p => p.id === item.productId);
      return product && product.stock >= item.quantity;
    });
  };

  // Process order
  const handleOrderAction = (orderId, action) => {
    setOrders(orders.map(order => {
      if (order.id === orderId) {
        if (action === 'approve') {
          // Deduct from inventory
          order.items.forEach(item => {
            setInventory(prev => prev.map(p => 
              p.id === item.productId 
                ? { ...p, stock: p.stock - item.quantity }
                : p
            ));
          });
          return { ...order, status: 'preparing' };
        } else if (action === 'complete') {
          return { ...order, status: 'shipped' };
        } else if (action === 'reject') {
          return { ...order, status: 'rejected' };
        }
      }
      return order;
    }));
  };

  // Calculate order total
  const calculateTotal = (orderItems) => {
    return orderItems.reduce((sum, item) => {
      const product = inventory.find(p => p.id === item.productId);
      return sum + (product ? product.price * item.quantity : 0);
    }, 0).toFixed(2);
  };

  // Admin Inventory Management View
  const AdminView = () => (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Inventory Management</h2>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
        >
          <Plus size={20} /> Add Item
        </button>
      </div>

      {showAddForm && (
        <div className="bg-blue-50 p-4 rounded-lg mb-4">
          <h3 className="font-semibold mb-3">Add New Item</h3>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              placeholder="Item name"
              value={newItem.name}
              onChange={(e) => setNewItem({...newItem, name: e.target.value})}
              className="px-3 py-2 border rounded"
            />
            <input
              type="number"
              placeholder="Price"
              value={newItem.price}
              onChange={(e) => setNewItem({...newItem, price: e.target.value})}
              className="px-3 py-2 border rounded"
            />
            <input
              type="number"
              placeholder="Stock"
              value={newItem.stock}
              onChange={(e) => setNewItem({...newItem, stock: e.target.value})}
              className="px-3 py-2 border rounded"
            />
            <select
              value={newItem.unit}
              onChange={(e) => setNewItem({...newItem, unit: e.target.value})}
              className="px-3 py-2 border rounded"
            >
              <option value="kg">kg</option>
              <option value="liter">liter</option>
              <option value="piece">piece</option>
              <option value="loaf">loaf</option>
            </select>
          </div>
          <div className="flex gap-2 mt-3">
            <button
              onClick={handleAddItem}
              className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
            >
              Save
            </button>
            <button
              onClick={() => {
                setShowAddForm(false);
                setNewItem({ name: '', price: '', stock: '', unit: 'kg' });
              }}
              className="bg-gray-400 text-white px-4 py-2 rounded hover:bg-gray-500"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {inventory.map(item => (
          <div key={item.id} className="bg-white p-4 rounded-lg shadow border">
            {editingItem?.id === item.id ? (
              <div className="space-y-3">
                <input
                  type="text"
                  value={editingItem.name}
                  onChange={(e) => setEditingItem({...editingItem, name: e.target.value})}
                  className="w-full px-3 py-2 border rounded"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="number"
                    value={editingItem.price}
                    onChange={(e) => setEditingItem({...editingItem, price: parseFloat(e.target.value)})}
                    className="px-3 py-2 border rounded"
                  />
                  <input
                    type="number"
                    value={editingItem.stock}
                    onChange={(e) => setEditingItem({...editingItem, stock: parseInt(e.target.value)})}
                    className="px-3 py-2 border rounded"
                  />
                  <select
                    value={editingItem.unit}
                    onChange={(e) => setEditingItem({...editingItem, unit: e.target.value})}
                    className="px-3 py-2 border rounded"
                  >
                    <option value="kg">kg</option>
                    <option value="liter">liter</option>
                    <option value="piece">piece</option>
                    <option value="loaf">loaf</option>
                  </select>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleUpdateItem(item.id)}
                    className="bg-blue-600 text-white px-4 py-1 rounded hover:bg-blue-700"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setEditingItem(null)}
                    className="bg-gray-400 text-white px-4 py-1 rounded hover:bg-gray-500"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-semibold text-lg">{item.name}</h3>
                  <div className="flex gap-4 text-sm text-gray-600 mt-1">
                    <span>Price: ${item.price}/{item.unit}</span>
                    <span className={item.stock < 10 ? 'text-red-600 font-semibold' : ''}>
                      Stock: {item.stock} {item.unit}
                    </span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setEditingItem(item)}
                    className="p-2 text-blue-600 hover:bg-blue-50 rounded"
                  >
                    <Edit2 size={18} />
                  </button>
                  <button
                    onClick={() => handleDeleteItem(item.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  // Orders Management View
  const OrdersView = () => (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-gray-800 mb-6">Order Management</h2>
      
      {orders.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          <MessageSquare size={48} className="mx-auto mb-3 opacity-50" />
          <p>No orders yet. Orders from WhatsApp will appear here.</p>
        </div>
      ) : (
        orders.map(order => {
          const isAvailable = checkAvailability(order);
          const total = calculateTotal(order.items);
          
          return (
            <div key={order.id} className="bg-white p-5 rounded-lg shadow border">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <MessageSquare size={18} className="text-green-600" />
                    <h3 className="font-bold text-lg">{order.customer}</h3>
                  </div>
                  <p className="text-sm text-gray-600">{order.phone}</p>
                  <p className="text-xs text-gray-500 mt-1">
                    {new Date(order.timestamp).toLocaleString()}
                  </p>
                </div>
                <span className={`px-3 py-1 rounded-full text-sm font-semibold ${
                  order.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                  order.status === 'preparing' ? 'bg-blue-100 text-blue-800' :
                  order.status === 'shipped' ? 'bg-green-100 text-green-800' :
                  'bg-red-100 text-red-800'
                }`}>
                  {order.status.toUpperCase()}
                </span>
              </div>

              <div className="border-t pt-3 mb-3">
                <h4 className="font-semibold mb-2 text-sm">Order Items:</h4>
                {order.items.map((item, idx) => {
                  const product = inventory.find(p => p.id === item.productId);
                  const itemAvailable = product && product.stock >= item.quantity;
                  
                  return (
                    <div key={idx} className="flex justify-between text-sm py-1">
                      <span className={!itemAvailable ? 'text-red-600' : ''}>
                        {product?.name} x {item.quantity}
                        {!itemAvailable && ' ⚠️ Out of stock'}
                      </span>
                      <span>${(product?.price * item.quantity).toFixed(2)}</span>
                    </div>
                  );
                })}
                <div className="border-t mt-2 pt-2 flex justify-between font-bold">
                  <span>Total:</span>
                  <span>${total}</span>
                </div>
              </div>

              {!isAvailable && order.status === 'pending' && (
                <div className="bg-red-50 border border-red-200 text-red-800 px-3 py-2 rounded mb-3 text-sm">
                  ⚠️ Some items are out of stock. Cannot fulfill order.
                </div>
              )}

              <div className="flex gap-2">
                {order.status === 'pending' && (
                  <>
                    <button
                      onClick={() => handleOrderAction(order.id, 'approve')}
                      disabled={!isAvailable}
                      className={`flex-1 flex items-center justify-center gap-2 py-2 rounded font-semibold ${
                        isAvailable 
                          ? 'bg-green-600 text-white hover:bg-green-700' 
                          : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      }`}
                    >
                      <CheckCircle size={18} /> Approve & Start Preparing
                    </button>
                    <button
                      onClick={() => handleOrderAction(order.id, 'reject')}
                      className="flex-1 flex items-center justify-center gap-2 bg-red-600 text-white py-2 rounded font-semibold hover:bg-red-700"
                    >
                      <XCircle size={18} /> Reject
                    </button>
                  </>
                )}
                {order.status === 'preparing' && (
                  <button
                    onClick={() => handleOrderAction(order.id, 'complete')}
                    className="flex-1 flex items-center justify-center gap-2 bg-blue-600 text-white py-2 rounded font-semibold hover:bg-blue-700"
                  >
                    <Package size={18} /> Mark as Shipped
                  </button>
                )}
                {order.status === 'shipped' && (
                  <div className="flex-1 text-center py-2 bg-green-50 text-green-800 rounded font-semibold">
                    ✓ Order Completed
                  </div>
                )}
                {order.status === 'rejected' && (
                  <div className="flex-1 text-center py-2 bg-red-50 text-red-800 rounded font-semibold">
                    ✗ Order Rejected
                  </div>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );

  return (
    <div className="max-w-4xl mx-auto p-4 bg-gray-50 min-h-screen">
      <div className="bg-gradient-to-r from-green-600 to-green-700 text-white p-6 rounded-lg mb-6 shadow-lg">
        <h1 className="text-3xl font-bold mb-2">OPAL Grocery Shop</h1>
        <p className="text-green-100">Admin Management Portal</p>
      </div>

      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setCurrentView('admin')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-semibold transition ${
            currentView === 'admin'
              ? 'bg-green-600 text-white'
              : 'bg-white text-gray-700 hover:bg-gray-100'
          }`}
        >
          <Package size={20} />
          Inventory
        </button>
        <button
          onClick={() => setCurrentView('orders')}
          className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-semibold transition relative ${
            currentView === 'orders'
              ? 'bg-green-600 text-white'
              : 'bg-white text-gray-700 hover:bg-gray-100'
          }`}
        >
          <ShoppingCart size={20} />
          Orders
          {orders.filter(o => o.status === 'pending').length > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-6 h-6 flex items-center justify-center">
              {orders.filter(o => o.status === 'pending').length}
            </span>
          )}
        </button>
      </div>

      <div className="bg-white rounded-lg shadow-lg p-6">
        {currentView === 'admin' ? <AdminView /> : <OrdersView />}
      </div>

      <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm">
        <h3 className="font-semibold text-blue-900 mb-2">💡 Demo Information</h3>
        <p className="text-blue-800">
          This is a functional prototype demonstrating the workflow. In production, this would connect to:
          WhatsApp Business API for order reception, a real database (PostgreSQL/MongoDB), 
          payment gateway (Stripe/PayPal), and push notifications for real-time updates.
        </p>
      </div>
    </div>
  );
};

export default GroceryShopApp;