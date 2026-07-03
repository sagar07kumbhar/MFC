const router = require('express').Router();
const db = require('../config/db');
const { auth } = require('../middleware/auth');
router.use(auth);

// Main dashboard stats — called every time dashboard loads
router.get('/stats', async (req, res) => {
  let month = +(req.query.month || (new Date().getMonth() + 1));
  let year = +(req.query.year || new Date().getFullYear());
  try {
    // If no trips this month yet, fall back to last month automatically
    const [[thisMonthCheck]] = await db.query(
      'SELECT COUNT(*) AS cnt FROM trips WHERE MONTH(trip_date)=? AND YEAR(trip_date)=? AND status != ?',
      [month, year, 'cancelled']);
    let usingLastMonth = false;
    if (thisMonthCheck.cnt === 0) {
      // Roll back one month
      if (month === 1) { month = 12; year = year - 1; }
      else { month = month - 1; }
      usingLastMonth = true;
    }
    // Revenue this month — owned trips only (freight is your revenue)
    // Only count completed + in_progress trips (not planned, not cancelled)
    const [[owned]] = await db.query(`
      SELECT COALESCE(SUM(freight_amount + detention_charges + kata_charges + loading_charges + unloading_charges), 0) AS rev
      FROM trips
      WHERE trip_type='owned' AND MONTH(trip_date)=? AND YEAR(trip_date)=?
        AND status IN ('completed','in_progress')`, [month, year]);

    // Brokerage commission this month
    const [[brokerage]] = await db.query(`
      SELECT COALESCE(SUM(commission_amount), 0) AS rev
      FROM trips
      WHERE trip_type='brokerage' AND MONTH(trip_date)=? AND YEAR(trip_date)=?
        AND status IN ('completed','in_progress')`, [month, year]);

    // Trip expenses (diesel, toll etc) this month — owned only
    const [[expenses]] = await db.query(`
      SELECT COALESCE(SUM(te.amount), 0) AS total
      FROM trip_expenses te
      JOIN trips t ON te.trip_id = t.id
      WHERE MONTH(t.trip_date)=? AND YEAR(t.trip_date)=?
        AND t.status IN ('completed','in_progress')`, [month, year]);

    // Trip count this month (all statuses except cancelled)
    const [[trips]] = await db.query(`
      SELECT COUNT(*) AS total FROM trips
      WHERE MONTH(trip_date)=? AND YEAR(trip_date)=? AND status != 'cancelled'`, [month, year]);

    // Active fleet
    const [[trucks]] = await db.query(`SELECT COUNT(*) AS total FROM trucks WHERE is_active=1`);
    const [[drivers]] = await db.query(`SELECT COUNT(*) AS total FROM drivers WHERE is_active=1`);

    // Pending invoices (owned trips only — brokerage has no invoice)
    const [[pending]] = await db.query(`
      SELECT COUNT(*) AS count, COALESCE(SUM(total_amount - amount_paid), 0) AS amount
      FROM invoices WHERE payment_status != 'paid'`);

    // Expiring OR already-expired documents (within next 30 days, or in the past)
    const [[expiring]] = await db.query(`
      SELECT COUNT(*) AS count FROM (
        SELECT id FROM trucks WHERE
          (rc_expiry           <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)) OR
          (puc_expiry          <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)) OR
          (fitness_expiry      <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)) OR
          (insurance_expiry    <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)) OR
          (permit_expiry       <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)) OR
          (state_permit_expiry IS NOT NULL AND state_permit_expiry <= DATE_ADD(CURDATE(), INTERVAL 30 DAY))
        UNION
        SELECT id FROM drivers WHERE
          license_expiry <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)
      ) AS alerts`);

    // 6-month trend
    const [trend] = await db.query(`
      SELECT
        DATE_FORMAT(trip_date,'%b %Y') AS month_label,
        DATE_FORMAT(trip_date,'%Y-%m') AS month_sort,
        COALESCE(SUM(CASE WHEN trip_type='owned'
          THEN freight_amount + detention_charges + kata_charges + loading_charges + unloading_charges
          ELSE 0 END), 0) AS owned_revenue,
        COALESCE(SUM(CASE WHEN trip_type='brokerage' THEN commission_amount ELSE 0 END), 0) AS brokerage_commission,
        COUNT(*) AS trips
      FROM trips
      WHERE trip_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
        AND status != 'cancelled'
      GROUP BY DATE_FORMAT(trip_date,'%Y-%m'), DATE_FORMAT(trip_date,'%b %Y')
      ORDER BY month_sort ASC`);

    // Top routes by revenue (completed trips)
    const [routes] = await db.query(`
      SELECT
        CONCAT(from_location, ' → ', to_location) AS route,
        COUNT(*) AS trips,
        SUM(freight_amount) AS revenue
      FROM trips
      WHERE status = 'completed' AND trip_type = 'owned'
      GROUP BY from_location, to_location
      ORDER BY revenue DESC LIMIT 5`);

    // Brokerage pending payout
    const [[brokeragePending]] = await db.query(`
      SELECT COALESCE(SUM(balance_due), 0) AS total FROM owner_payments WHERE status != 'settled'`);

    res.json({
      monthly: {
        owned_revenue: +owned.rev,
        brokerage_commission: +brokerage.rev,
        total_revenue: +owned.rev + +brokerage.rev,
        expenses: +expenses.total,
        net_profit: +owned.rev + +brokerage.rev - +expenses.total,
        trips: +trips.total,
      },
      fleet: { trucks: +trucks.total, drivers: +drivers.total },
      pending_invoices: { count: +pending.count, amount: +pending.amount },
      expiring_docs: +expiring.count,
      using_last_month: usingLastMonth,
      brokerage_pending: +brokeragePending.total,
      trend,
      top_routes: routes,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to load dashboard stats' });
  }
});

// Truck summary for maintenance page
router.get('/truck-summary/:truck_id', async (req, res) => {
  try {
    // FY filter — defaults to current FY (Apr-Mar)
    const now = new Date();
    const m = now.getMonth(); // 0-indexed
    const fyYear = req.query.fy ? +req.query.fy : (m >= 3 ? now.getFullYear() : now.getFullYear() - 1);
    const fyStart = `${fyYear}-04-01`;
    const fyEnd = `${fyYear + 1}-03-31`;
    const tid = req.params.truck_id;

    const [rows] = await db.query(`
      SELECT
        t.id, t.truck_number, t.make, t.model, t.year,
        -- Revenue (completed trips in FY)
        COALESCE((SELECT SUM(freight_amount + detention_charges + kata_charges + loading_charges + unloading_charges)
          FROM trips WHERE truck_id=t.id AND status='completed'
          AND trip_date BETWEEN ? AND ?),0) AS total_revenue,
        -- Trip counts
        COALESCE((SELECT COUNT(*) FROM trips WHERE truck_id=t.id
          AND trip_date BETWEEN ? AND ?),0) AS total_trips,
        COALESCE((SELECT SUM(distance_km) FROM trips WHERE truck_id=t.id
          AND trip_date BETWEEN ? AND ?),0) AS total_km,
        -- Trip expenses (diesel, toll, RTO from trip form)
        COALESCE((SELECT SUM(te.amount) FROM trip_expenses te
          JOIN trips tr ON te.trip_id=tr.id
          WHERE tr.truck_id=t.id AND te.expense_type='diesel'
          AND tr.trip_date BETWEEN ? AND ?),0) AS trip_diesel,
        COALESCE((SELECT SUM(te.amount) FROM trip_expenses te
          JOIN trips tr ON te.trip_id=tr.id
          WHERE tr.truck_id=t.id AND te.expense_type='toll'
          AND tr.trip_date BETWEEN ? AND ?),0) AS trip_toll,
        COALESCE((SELECT SUM(te.amount) FROM trip_expenses te
          JOIN trips tr ON te.trip_id=tr.id
          WHERE tr.truck_id=t.id AND te.expense_type='rto'
          AND tr.trip_date BETWEEN ? AND ?),0) AS trip_rto,
        COALESCE((SELECT SUM(te.amount) FROM trip_expenses te
          JOIN trips tr ON te.trip_id=tr.id
          WHERE tr.truck_id=t.id AND te.expense_type NOT IN ('diesel','toll','rto')
          AND tr.trip_date BETWEEN ? AND ?),0) AS trip_other,
        COALESCE((SELECT SUM(te.amount) FROM trip_expenses te
          JOIN trips tr ON te.trip_id=tr.id
          WHERE tr.truck_id=t.id
          AND tr.trip_date BETWEEN ? AND ?),0) AS total_trip_expenses,
        -- Maintenance costs (manual logs)
        COALESCE((SELECT SUM(cost) FROM maintenance_logs WHERE truck_id=t.id
          AND log_type='servicing' AND service_date BETWEEN ? AND ?),0) AS servicing_cost,
        COALESCE((SELECT SUM(cost) FROM maintenance_logs WHERE truck_id=t.id
          AND log_type='fuel' AND service_date BETWEEN ? AND ?),0) AS manual_fuel_cost,
        COALESCE((SELECT SUM(cost) FROM maintenance_logs WHERE truck_id=t.id
          AND log_type='repair' AND service_date BETWEEN ? AND ?),0) AS repair_cost,
        -- Tyre cost
        COALESCE((SELECT SUM(purchase_cost) FROM tyre_logs WHERE truck_id=t.id
          AND event_type='new_fit' AND event_date BETWEEN ? AND ?),0) AS tyre_cost,
        -- Driver pay (from trips)
        COALESCE((SELECT SUM(driver_extra_pay) FROM trips WHERE truck_id=t.id
          AND trip_date BETWEEN ? AND ?),0) AS driver_pay
      FROM trucks t WHERE t.id = ?`,
      [fyStart, fyEnd, fyStart, fyEnd, fyStart, fyEnd,
        fyStart, fyEnd, fyStart, fyEnd, fyStart, fyEnd, fyStart, fyEnd, fyStart, fyEnd,
        fyStart, fyEnd, fyStart, fyEnd, fyStart, fyEnd,
        fyStart, fyEnd, fyStart, fyEnd,
        tid]);

    if (!rows.length) return res.status(404).json({ error: 'Truck not found' });
    const s = rows[0];

    // Compute totals server-side
    s.total_expenses = +s.total_trip_expenses + +s.servicing_cost + +s.manual_fuel_cost + +s.repair_cost + +s.tyre_cost + +s.driver_pay;
    s.net_contribution = +s.total_revenue - s.total_expenses;
    s.fy_label = `FY ${fyYear}-${String(fyYear + 1).slice(-2)}`;
    s.fy_start = fyStart;
    s.fy_end = fyEnd;

    res.json(s);
  } catch (err) { console.error(err); res.status(500).json({ error: 'Failed' }); }
});

module.exports = router;