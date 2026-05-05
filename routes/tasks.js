const express = require('express');
const db = require('../config/db');
const { authenticate, authorizeAdmin } = require('../middleware/auth');

const router = express.Router();

const VALID_STATUSES = ['To Do', 'In Progress', 'Completed'];

router.use(authenticate);

router.get('/admin/all', authorizeAdmin, async (req, res, next) => {
  try {
    const [tasks] = await db.query(`
      SELECT t.*, u.username, u.email
      FROM tasks t
      JOIN users u ON t.user_id = u.id
      ORDER BY t.created_at DESC
    `);
    res.json({ count: tasks.length, tasks });
  } catch (err) {
    next(err);
  }
});

router.get('/', async (req, res, next) => {
  try {
    const { status, sort, search } = req.query;

    if (status && !VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}` });
    }

    const validSortColumns = { title: 'title', status: 'status', created_at: 'created_at' };
    const sortColumn = validSortColumns[sort] || 'created_at';

    let query, params;

    if (req.user.role === 'admin') {
      query = `
        SELECT t.*, u.username, u.email
        FROM tasks t
        JOIN users u ON t.user_id = u.id
        WHERE 1=1
      `;
      params = [];
    } else {
      query = `SELECT t.* FROM tasks t WHERE t.user_id = ?`;
      params = [req.user.id];
    }

    if (status) {
      query += ` AND t.status = ?`;
      params.push(status);
    }

    if (search) {
      query += ` AND (t.title LIKE ? OR t.description LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }

    query += ` ORDER BY t.${sortColumn} DESC`;

    const [tasks] = await db.query(query, params);
    res.json({ count: tasks.length, tasks });
  } catch (err) {
    next(err);
  }
});

// GET 
router.get('/:id', async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT * FROM tasks WHERE id = ?', [req.params.id]);
    const task = rows[0];

    if (!task) return res.status(404).json({ error: 'Task not found.' });

    if (req.user.role !== 'admin' && task.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    res.json(task);
  } catch (err) {
    next(err);
  }
});

// POST 
router.post('/', async (req, res, next) => {
  try {
    const { title, description = '', status = 'To Do' } = req.body;

    if (!title || title.trim() === '') {
      return res.status(400).json({ error: 'Title is required.' });
    }

    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}` });
    }

    const [result] = await db.query(
      'INSERT INTO tasks (user_id, title, description, status) VALUES (?, ?, ?, ?)',
      [req.user.id, title.trim(), description.trim(), status]
    );

    const [rows] = await db.query('SELECT * FROM tasks WHERE id = ?', [result.insertId]);
    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

// PUT 
router.put('/:id', async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT * FROM tasks WHERE id = ?', [req.params.id]);
    const task = rows[0];

    if (!task) return res.status(404).json({ error: 'Task not found.' });

    if (req.user.role !== 'admin' && task.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    const { title, description, status } = req.body;

    if (title !== undefined && title.trim() === '') {
      return res.status(400).json({ error: 'Title cannot be empty.' });
    }

    if (status !== undefined && !VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}` });
    }

    const newTitle = title !== undefined ? title.trim() : task.title;
    const newDescription = description !== undefined ? description.trim() : task.description;
    const newStatus = status !== undefined ? status : task.status;

    await db.query(
      'UPDATE tasks SET title = ?, description = ?, status = ? WHERE id = ?',
      [newTitle, newDescription, newStatus, task.id]
    );

    const [updated] = await db.query('SELECT * FROM tasks WHERE id = ?', [task.id]);
    res.json(updated[0]);
  } catch (err) {
    next(err);
  }
});


router.patch('/:id/status', async (req, res, next) => {
  try {
    const { status } = req.body;

    if (!status) return res.status(400).json({ error: 'status field is required.' });
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}` });
    }

    const [rows] = await db.query('SELECT * FROM tasks WHERE id = ?', [req.params.id]);
    const task = rows[0];

    if (!task) return res.status(404).json({ error: 'Task not found.' });

    if (req.user.role !== 'admin' && task.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    await db.query('UPDATE tasks SET status = ? WHERE id = ?', [status, task.id]);
    const [updated] = await db.query('SELECT * FROM tasks WHERE id = ?', [task.id]);
    res.json(updated[0]);
  } catch (err) {
    next(err);
  }
});

// DELETE 
router.delete('/:id', async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT * FROM tasks WHERE id = ?', [req.params.id]);
    const task = rows[0];

    if (!task) return res.status(404).json({ error: 'Task not found.' });

    if (req.user.role !== 'admin' && task.user_id !== req.user.id) {
      return res.status(403).json({ error: 'Access denied.' });
    }

    await db.query('DELETE FROM tasks WHERE id = ?', [task.id]);
    res.json({ message: 'Task deleted successfully.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
