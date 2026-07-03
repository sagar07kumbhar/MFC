const router = require('express').Router();
const db = require('../config/db');
const { auth } = require('../middleware/auth');

router.use(auth);

// GET all invoices
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT i.*, c.name AS consignee_name
      FROM invoices i
      LEFT JOIN consignees c ON i.consignee_id = c.id
      ORDER BY i.created_at DESC`);
    res.json(rows);
  } catch (err) { console.error(err); res.status(500).json({ error: 'Failed' }); }
});

// GET single invoice with trip details + company settings
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT
        i.*,
        c.name     AS consignee_name,
        c.gstin    AS consignee_gstin,
        c.address  AS consignee_address,
        c.city     AS consignee_city,
        c.state    AS consignee_state,
        s.business_name, s.gstin AS company_gstin, s.pan,
        s.bank_name, s.bank_account, s.bank_ifsc,
        s.phone    AS company_phone,
        s.address  AS company_address
      FROM invoices i
      LEFT JOIN consignees c ON i.consignee_id = c.id
      CROSS JOIN settings s
      WHERE i.id = ?`, [req.params.id]);

    if (!rows.length) return res.status(404).json({ error: 'Not found' });
    const inv = rows[0];

    // Load linked trips
    if (inv.trip_ids) {
      try {
        // trip_ids stored as JSON string e.g. "[1]" or "[1,2,3]"
        const raw = typeof inv.trip_ids === 'string'
          ? JSON.parse(inv.trip_ids) : inv.trip_ids;
        const ids = Array.isArray(raw) ? raw.filter(Boolean) : [];

        if (ids.length) {
          // Use separate queries to avoid IN(?) array issue
          const trips = [];
          for (const id of ids) {
            const [t] = await db.query(`
              SELECT t.*, tr.truck_number, d.name AS driver_name
              FROM trips t
              LEFT JOIN trucks  tr ON t.truck_id  = tr.id
              LEFT JOIN drivers d  ON t.driver_id = d.id
              WHERE t.id = ?`, [id]);
            if (t.length) trips.push(t[0]);
          }
          inv.trips = trips;
        }
      } catch (e) {
        console.error('Error loading trips for invoice:', e.message);
        inv.trips = [];
      }
    }

    if (!inv.trips) inv.trips = [];
    res.json(inv);
  } catch (err) { console.error(err); res.status(500).json({ error: 'Failed' }); }
});

// POST — manual invoice creation
router.post('/', async (req, res) => {
  try {
    const d = req.body;
    const [r] = await db.query(
      `INSERT INTO invoices
        (invoice_number, invoice_date, consignee_id, trip_ids,
         subtotal, gst_amount, total_amount, amount_paid, payment_status, notes)
       VALUES (?,?,?,?,?,?,?,?,?,?)`,
      [d.invoice_number, d.invoice_date, d.consignee_id || null,
      JSON.stringify(d.trip_ids || []),
      d.subtotal || 0, d.gst_amount || 0, d.total_amount || 0,
      d.amount_paid || 0, d.payment_status || 'unpaid', d.notes || '']);
    res.status(201).json({ id: r.insertId });
  } catch (err) { console.error(err); res.status(500).json({ error: 'Failed' }); }
});

// PUT — record payment (also syncs advance_paid + balance_due on linked trips)
// Supports an optional one-time discount/write-off for the remaining shortfall.
// Once discount_amount is set on an invoice, it can never be changed again —
// this endpoint will silently keep the existing discount if one already exists.
router.put('/:id/payment', async (req, res) => {
  try {
    const { amount_paid, payment_status, discount_amount, discount_reason } = req.body;
    const [rows] = await db.query(
      'SELECT total_amount, trip_ids, discount_amount, discount_reason FROM invoices WHERE id=?',
      [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Invoice not found' });

    const total = +rows[0].total_amount;
    const paid = +amount_paid || 0;

    // Discount is one-time only. If already applied, keep the original — ignore any
    // new value sent from the client.
    const existingDiscount = +rows[0].discount_amount || 0;
    const discount = existingDiscount > 0 ? existingDiscount : Math.max(0, +discount_amount || 0);
    const discountReason = existingDiscount > 0 ? rows[0].discount_reason : (discount_reason || null);

    const settled = paid + discount;
    const status = payment_status || (settled >= total ? 'paid' : settled > 0 ? 'partial' : 'unpaid');

    // 1. Update invoice
    await db.query(
      'UPDATE invoices SET amount_paid=?, discount_amount=?, discount_reason=?, payment_status=? WHERE id=?',
      [paid, discount, discountReason, status, req.params.id]);

    // 2. Sync trips — update final_settlement, discount and balance_due
    // advance_paid = initial advance (never changed here)
    // final_settlement = anything paid beyond the initial advance
    // balance_due now also nets out the discount, so a discounted invoice
    // shows the trip as fully settled instead of permanently "due"
    if (rows[0].trip_ids) {
      try {
        const ids = JSON.parse(rows[0].trip_ids);
        for (const tripId of ids) {
          const [[trip]] = await db.query(
            `SELECT freight_amount, advance_paid,
              detention_charges, kata_charges, loading_charges,
              unloading_charges, gst_amount
             FROM trips WHERE id=?`, [tripId]);
          if (!trip) continue;
          const totalBillable = (+trip.freight_amount || 0)
            + (+trip.detention_charges || 0) + (+trip.kata_charges || 0)
            + (+trip.loading_charges || 0) + (+trip.unloading_charges || 0)
            + (+trip.gst_amount || 0);
          const initAdv = +trip.advance_paid || 0;
          // final_settlement = total invoice paid minus initial advance
          const finalSettle = Math.max(0, Math.min(paid - initAdv, totalBillable - initAdv));
          const newBalance = Math.max(0, totalBillable - initAdv - finalSettle - discount);
          await db.query(
            'UPDATE trips SET final_settlement=?, balance_due=?, discount_amount=?, discount_reason=? WHERE id=?',
            [finalSettle, newBalance, discount, discountReason, tripId]);
        }
      } catch (e) {
        console.error('Error syncing trip after invoice payment:', e.message);
      }
    }

    res.json({ message: 'Payment updated', amount_paid: paid, discount_amount: discount, payment_status: status });
  } catch (err) { console.error(err); res.status(500).json({ error: err.message }); }
});

module.exports = router;