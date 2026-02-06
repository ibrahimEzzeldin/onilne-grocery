const express = require('express');
const router = express.Router();
const { db } = require('../db/init');

router.post('/signup', (req, res) => {
  const { name, email, password } = req.body;
  db.run(
    'INSERT INTO users (name, email, password) VALUES (?, ?, ?)',
    [name, email, password],
    function(err) {
      if (err) return res.status(400).json({ error: 'Email already exists' });
      res.json({ id: this.lastID, name, email });
    }
  );
});

router.post('/signin', (req, res) => {
  const { email, password } = req.body;
  db.get(
    'SELECT id, name, email FROM users WHERE email=? AND password=?',
    [email, password],
    (err, user) => {
      if (err || !user) return res.status(401).json({ error: 'Invalid credentials' });
      res.json(user);
    }
  );
});

module.exports = router;
