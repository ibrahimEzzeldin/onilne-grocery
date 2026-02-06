const express = require('express');
const router = express.Router();
const { db } = require('../db/init');

router.get('/', (req, res) => {
  db.all('SELECT * FROM inventory ORDER BY id DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

router.post('/', (req, res) => {
  
  if (!name || !category || price === undefined || quantity === undefined) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  if (Number(price) < 0 || Number(quantity) < 0) {
    return res.status(400).json({ error: 'Invalid price or quantity' });
  }
  
  db.run(
    'INSERT INTO inventory (name, category, price, quantity) VALUES (?, ?, ?, ?)',
    [name, category, price, quantity],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, name, category, price, quantity });
    }
  );
});

router.put('/:id', (req, res) => {
  
  if (price === undefined || quantity === undefined) {
    return res.status(400).json({ error: 'Missing price or quantity' });
  }
  if (Number(price) < 0 || Number(quantity) < 0) {
    return res.status(400).json({ error: 'Invalid price or quantity' });
  }
  const { id } = req.params;
  
  db.run(
    'UPDATE inventory SET price=?, quantity=? WHERE id=?',
    [price, quantity, id],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ updated: this.changes });
    }
  );
});

router.delete('/:id', (req, res) => {
  const { id } = req.params;
  db.run('DELETE FROM inventory WHERE id=?', [id], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ deleted: this.changes });
  });
});

module.exports = router;
