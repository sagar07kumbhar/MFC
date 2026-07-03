const router = require('express').Router();
const db = require('../config/db');
const { auth } = require('../middleware/auth');

router.use(auth);

// GET /api/trip-expenses?trip_id=X  — get all expenses for a trip
// GET /api/trip-expenses (no trip_id) — get ALL expenses with trip info, for analytics
router.get('/', async (req, res) => {
  const { trip_id } = req.query;
  try {
    if (trip_id) {
      const [rows] = await db.query(
        'SELECT * FROM trip_expenses WHERE trip_id = ? ORDER BY expense_date ASC, id ASC',
        [trip_id]
      );
      return res.json(rows);
    }
    // No trip_id — support truck_id + fy filters for Maintenance page
    const { truck_id, fy } = req.query;
    let where = '1=1';
    const params = [];
    if (truck_id) { where += ' AND t.truck_id=?'; params.push(+truck_id); }
    if (fy) {
      const fyYear = +fy;
      where += ' AND t.trip_date BETWEEN ? AND ?';
      params.push(`${fyYear}-04-01`, `${fyYear + 1}-03-31`);
    }
    const [rows] = await db.query(`
      SELECT te.*, t.truck_id, t.driver_id, t.trip_date AS trip_trip_date
      FROM trip_expenses te
      JOIN trips t ON te.trip_id = t.id
      WHERE ${where}
      ORDER BY te.expense_date DESC`, params);
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch expenses' });
  }
});

// POST /api/trip-expenses  — add one expense
router.post('/', async (req, res) => {
  const { trip_id, expense_type, amount, description, expense_date } = req.body;
  if (!trip_id || !expense_type || !amount) {
    return res.status(400).json({ error: 'trip_id, expense_type, amount required' });
  }
  try {
    const [r] = await db.query(
      'INSERT INTO trip_expenses (trip_id, expense_type, amount, description, expense_date) VALUES (?,?,?,?,?)',
      [trip_id, expense_type, +amount, description || '', expense_date || null]
    );
    res.status(201).json({ id: r.insertId });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to save expense' });
  }
});

// DELETE /api/trip-expenses/by-trip/:trip_id  — delete ALL expenses for a trip (used before re-saving)
router.delete('/by-trip/:trip_id', async (req, res) => {
  try {
    await db.query('DELETE FROM trip_expenses WHERE trip_id = ?', [req.params.trip_id]);
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete' });
  }
});

// DELETE /api/trip-expenses/:id  — delete one expense
router.delete('/:id', async (req, res) => {
  try {
    await db.query('DELETE FROM trip_expenses WHERE id = ?', [req.params.id]);
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete' });
  }
});

module.exports = router;