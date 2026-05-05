const express = require('express');
const db = require('../config/db');
const { authenticate, authorizeAdmin } = require('../middleware/auth');

const router = express.Router();

router.use(authenticate);

// GET 
router.get('/me', async (req, res, next) => {
  try {
    const [rows] = await db.query(
      'SELECT id, username, email, role, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'User not found.' });
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// GET 
router.get('/', authorizeAdmin, async (req, res, next) => {
  try {
    const [users] = await db.query(
      'SELECT id, username, email, role, created_at FROM users ORDER BY created_at DESC'
    );
    res.json({ count: users.length, users });
  } catch (err) {
    next(err);
  }
});

// DELETE 
router.delete('/:id', authorizeAdmin, async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT id FROM users WHERE id = ?', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'User not found.' });

    await db.query('DELETE FROM users WHERE id = ?', [req.params.id]);
    res.json({ message: 'User deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
