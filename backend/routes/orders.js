const express = require('express');
const router = express.Router();
const { db } = require('../db/init');

function mapOrderRow(orderRow, items) {
  return {
    id: orderRow.id,
    poNumber: orderRow.po_number,
    orderDate: orderRow.order_date,
    deliveryNotes: orderRow.delivery_notes,
    status: orderRow.status,
    subtotal: orderRow.subtotal,
    tax: orderRow.tax,
    total: orderRow.total,
    items
  };
}

router.get('/', (req, res) => {
  db.all('SELECT * FROM orders ORDER BY id DESC', [], (err, orders) => {
    if (err) return res.status(500).json({ error: err.message });
    if (orders.length === 0) return res.json([]);

    const orderIds = orders.map(o => o.id);
    const placeholders = orderIds.map(() => '?').join(',');
    db.all(
      `SELECT * FROM order_items WHERE order_id IN (${placeholders})`,
      orderIds,
      (err2, items) => {
        if (err2) return res.status(500).json({ error: err2.message });
        const itemsByOrder = items.reduce((acc, item) => {
          acc[item.order_id] = acc[item.order_id] || [];
          acc[item.order_id].push({
            id: item.id,
            orderId: item.order_id,
            name: item.item_name,
            price: item.item_price,
            orderQuantity: item.order_quantity
          });
          return acc;
        }, {});

        const payload = orders.map(o => mapOrderRow(o, itemsByOrder[o.id] || []));
        res.json(payload);
      }
    );
  });
});

router.post('/', (req, res) => {
  
  if (!poNumber || !orderDate || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  if (Number(subtotal) < 0 || Number(tax) < 0 || Number(total) < 0) {
    return res.status(400).json({ error: 'Invalid totals' });
  }
  for (const item of items) {
    if (!item.name || item.price === undefined || item.orderQuantity === undefined) {
      return res.status(400).json({ error: 'Invalid order items' });
    }
    if (Number(item.price) < 0 || Number(item.orderQuantity) <= 0) {
      return res.status(400).json({ error: 'Invalid order item values' });
    }
  }
  
  db.run(
    'INSERT INTO orders (po_number, order_date, delivery_notes, status, subtotal, tax, total) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [poNumber, orderDate, deliveryNotes || '', status || 'Pending', subtotal, tax, total],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      const orderId = this.lastID;
      const stmt = db.prepare('INSERT INTO order_items (order_id, item_name, item_price, order_quantity) VALUES (?, ?, ?, ?)');
      (items || []).forEach(item => {
        stmt.run(orderId, item.name, item.price, item.orderQuantity);
      });
      stmt.finalize();
      res.json({ id: orderId });
    }
  );
});

router.put('/:id/status', (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  db.run('UPDATE orders SET status=? WHERE id=?', [status, id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ updated: this.changes });
  });
});

module.exports = router;
