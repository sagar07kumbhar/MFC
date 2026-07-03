const router = require('express').Router();
const db = require('../config/db');
const { auth } = require('../middleware/auth');
const { adminOnly } = require('../middleware/rbac');

router.use(auth);

// GET all owner payments (brokerage only — exclude MFC own truck)
router.get('/', async (req, res) => {
    try {
        const [rows] = await db.query(`
      SELECT
        op.*,
        t.lr_number, t.trip_date, t.from_location, t.to_location,
        t.broker_truck_number
      FROM owner_payments op
      JOIN trips t ON op.trip_id = t.id
      WHERE op.owner_name != 'MFC (Own Truck)'
      ORDER BY op.created_at DESC
    `);
        res.json(rows);
    } catch (err) { console.error(err); res.status(500).json({ error: 'Failed' }); }
});

// PUT /api/owner-payments/:id/pay
// Records a payment — updates the specific record and recalculates
router.put('/:id/pay', adminOnly, async (req, res) => {
    const { amount } = req.body;
    if (!amount || +amount <= 0) {
        return res.status(400).json({ error: 'Valid payment amount required' });
    }
    try {
        // Get the payment record
        const [[rec]] = await db.query(
            'SELECT * FROM owner_payments WHERE id = ?', [req.params.id]
        );
        if (!rec) return res.status(404).json({ error: 'Record not found' });

        const newPaid = +rec.advance_paid + +amount;
        const newBalance = Math.max(0, +rec.payable_amount - newPaid);
        const newStatus = newBalance <= 0 ? 'settled'
            : newPaid > 0 ? 'advance_paid' : 'pending';

        // Update owner_payments record
        await db.query(`
      UPDATE owner_payments
      SET advance_paid = ?, balance_due = ?, status = ?
      WHERE id = ?`,
            [newPaid, newBalance, newStatus, req.params.id]
        );

        // Sync back to the trip
        await db.query(`
      UPDATE trips
      SET broker_advance_paid = ?,
          broker_payment_status = ?
      WHERE id = ?`,
            [newPaid, newStatus, rec.trip_id]
        );

        res.json({
            message: 'Payment recorded',
            advance_paid: newPaid,
            balance_due: newBalance,
            status: newStatus,
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;