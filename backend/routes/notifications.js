const express = require('express');
const router = express.Router();
const { db } = require('../db/init');

router.get('/', (req, res) => {
  db.all('SELECT * FROM notifications ORDER BY id DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

router.post('/', (req, res) => {
  const { title, message, type } = req.body;
  const createdAt = new Date().toISOString();
  db.run(
    'INSERT INTO notifications (title, message, type, created_at) VALUES (?, ?, ?, ?)',
    [title, message, type || 'info', createdAt],
    function(err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, title, message, type: type || 'info', created_at: createdAt });
    }
  );
});

router.delete('/', (req, res) => {
  db.run('DELETE FROM notifications', [], function(err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ deleted: this.changes });
  });
});

module.exports = router;
