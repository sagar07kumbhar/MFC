const router = require('express').Router();
const db = require('../config/db');
const { auth } = require('../middleware/auth');
router.use(auth);

router.get('/', async (req, res) => {
  const [r] = await db.query('SELECT * FROM trucks ORDER BY is_active DESC, truck_number');
  res.json(r);
});
router.get('/:id', async (req, res) => {
  const [r] = await db.query('SELECT * FROM trucks WHERE id=?', [req.params.id]);
  r.length ? res.json(r[0]) : res.status(404).json({ error: 'Not found' });
});
router.post('/', async (req, res) => {
  const d = req.body;
  try {
    const cols = ['truck_number', 'truck_type', 'wheel_count', 'make', 'model', 'year',
      'rc_expiry', 'puc_expiry', 'fitness_expiry', 'insurance_expiry', 'permit_expiry', 'state_permit_expiry',
      'loan_amount', 'loan_emi', 'loan_start_date', 'loan_tenure_months', 'is_active'];
    const vals = [d.truck_number, d.truck_type, d.wheel_count || '10', d.make, d.model, d.year,
    d.rc_expiry || null, d.puc_expiry || null, d.fitness_expiry || null, d.insurance_expiry || null, d.permit_expiry || null,
    d.state_permit_expiry || null,
    d.loan_amount || 0, d.loan_emi || 0, d.loan_start_date || null, d.loan_tenure_months || 0, d.is_active ?? 1];
    const [r] = await db.query(
      `INSERT INTO trucks (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`,
      vals);
    res.status(201).json({ id: r.insertId });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ error: 'Truck number already exists' });
    console.error(err);
    res.status(500).json({ error: 'Failed to add truck' });
  }
});
router.put('/:id', async (req, res) => {
  const d = req.body;
  const setCols = ['truck_number', 'truck_type', 'wheel_count', 'make', 'model', 'year',
    'rc_expiry', 'puc_expiry', 'fitness_expiry', 'insurance_expiry', 'permit_expiry', 'state_permit_expiry',
    'loan_amount', 'loan_emi', 'loan_start_date', 'loan_tenure_months', 'loan_paid_emis', 'is_active'];
  const setVals = [d.truck_number, d.truck_type, d.wheel_count, d.make, d.model, d.year,
  d.rc_expiry || null, d.puc_expiry || null, d.fitness_expiry || null, d.insurance_expiry || null, d.permit_expiry || null,
  d.state_permit_expiry || null,
  d.loan_amount || 0, d.loan_emi || 0, d.loan_start_date || null, d.loan_tenure_months || 0, d.loan_paid_emis || 0,
  d.is_active ?? 1];
  await db.query(
    `UPDATE trucks SET ${setCols.map(c => c + '=?').join(',')} WHERE id=?`,
    [...setVals, req.params.id]);
  res.json({ message: 'Updated' });
});
router.delete('/:id', async (req, res) => {
  await db.query('UPDATE trucks SET is_active=0 WHERE id=?', [req.params.id]);
  res.json({ message: 'Deactivated' });
});
module.exports = router;