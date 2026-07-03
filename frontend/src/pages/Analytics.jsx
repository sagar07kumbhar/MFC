import React, { useEffect, useState, useMemo } from 'react';
import { toDateStr } from '../utils/dateUtils';
import { Box, Typography, TextField, MenuItem, Tabs, Tab, CircularProgress, Button } from '@mui/material';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import api from '../utils/api';

const fmtL = n => { const v = +n || 0; return v >= 100000 ? `₹${(v / 100000).toFixed(1)}L` : v >= 1000 ? `₹${(v / 1000).toFixed(1)}K` : `₹${v}`; };
const fmt = n => `₹${(+n || 0).toLocaleString('en-IN')}`;

function Kpi({ label, value, sub, color }) {
  return (
    <Box sx={{ bgcolor: '#fff', borderRadius: '8px', border: '0.5px solid #e2e6ef', borderLeft: `3px solid ${color || '#2563eb'}`, p: '12px 14px' }}>
      <Typography sx={{ fontSize: 11, color: '#6b7a99', mb: 0.3 }}>{label}</Typography>
      <Typography sx={{ fontSize: 20, fontWeight: 500, color: typeof value === 'string' && value.startsWith('-') ? '#dc2626' : undefined }}>{value}</Typography>
      {sub && <Typography sx={{ fontSize: 11, color: '#6b7a99', mt: 0.2 }}>{sub}</Typography>}
    </Box>
  );
}

function Legend2({ items }) {
  return (
    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '12px', mb: 1 }}>
      {items.map(([c, l]) => (
        <Box key={l} sx={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
          <Box sx={{ width: 10, height: 10, bgcolor: c, borderRadius: '2px' }} />
          <Typography sx={{ fontSize: 11, color: '#6b7a99' }}>{l}</Typography>
        </Box>
      ))}
    </Box>
  );
}

// Financial year runs Apr -> Mar. Returns { label, startYear } for last 3 FYs
function getFYOptions() {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth(); // 0-indexed, 3 = April
  const currentFYStart = m >= 3 ? y : y - 1;
  return [0, 1, 2].map(back => {
    const start = currentFYStart - back;
    return { value: String(start), label: `FY ${start}-${String(start + 1).slice(-2)}` };
  });
}

// Returns the 12 month labels for a given FY start year, in Apr->Mar order
function getFYMonths(fyStartYear) {
  const months = [];
  for (let i = 0; i < 12; i++) {
    const m = (3 + i) % 12; // start at April (index 3)
    const y = m < 3 ? fyStartYear + 1 : fyStartYear; // Jan/Feb/Mar belong to next calendar year
    months.push({ key: `${y}-${String(m + 1).padStart(2, '0')}`, label: new Date(y, m, 1).toLocaleDateString('en-IN', { month: 'short' }) });
  }
  return months;
}

const COLORS = ['#1a2744', '#2563eb', '#16a34a', '#f59e0b', '#dc2626', '#7c3aed', '#0891b2'];
const FY_OPTIONS = getFYOptions();

export default function Analytics() {
  const [tab, setTab] = useState(0);
  const [trips, setTrips] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [trucks, setTrucks] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [fy, setFy] = useState(FY_OPTIONS[0].value);
  const [truckFilter, setTruckFilter] = useState('all');
  const [driverFilter, setDriverFilter] = useState('all');

  useEffect(() => {
    setLoading(true);
    Promise.all([
      api.get('/trips?limit=2000').then(r => setTrips(r.data.data || r.data || [])).catch(() => { }),
      api.get('/drivers').then(r => setDrivers(r.data || [])).catch(() => { }),
      api.get('/trucks').then(r => setTrucks(r.data || [])).catch(() => { }),
      api.get('/trip-expenses').then(r => setExpenses(r.data || [])).catch(() => { }),
    ]).finally(() => setLoading(false));
  }, []);

  // ── Apply filters: FY, truck, driver ──────────────────────────────────────
  const fyMonths = useMemo(() => getFYMonths(+fy), [fy]);
  const fyMonthKeys = useMemo(() => new Set(fyMonths.map(m => m.key)), [fyMonths]);

  const filteredTrips = useMemo(() => {
    return trips.filter(t => {
      const ds = toDateStr(t.trip_date);
      if (!ds) return false;
      const monthKey = ds.slice(0, 7);
      if (!fyMonthKeys.has(monthKey)) return false;
      if (truckFilter !== 'all' && String(t.truck_id) !== truckFilter) return false;
      if (driverFilter !== 'all' && String(t.driver_id) !== driverFilter) return false;
      return true;
    });
  }, [trips, fyMonthKeys, truckFilter, driverFilter]);

  const filteredTripIds = useMemo(() => new Set(filteredTrips.map(t => t.id)), [filteredTrips]);
  const filteredExpenses = useMemo(() =>
    expenses.filter(e => filteredTripIds.has(e.trip_id)), [expenses, filteredTripIds]);

  // ── Monthly aggregation for charts ────────────────────────────────────────
  const monthly = useMemo(() => {
    const map = {};
    fyMonths.forEach(m => { map[m.key] = { month: m.label, owned: 0, brokerage: 0, expenses: 0, trips: 0 }; });
    filteredTrips.forEach(t => {
      const key = toDateStr(t.trip_date).slice(0, 7);
      if (!map[key]) return;
      if (t.trip_type === 'owned') map[key].owned += +t.freight_amount || 0;
      else map[key].brokerage += +t.commission_amount || 0;
      map[key].trips++;
    });
    filteredExpenses.forEach(e => {
      const key = toDateStr(e.expense_date || e.trip_trip_date).slice(0, 7);
      if (map[key]) map[key].expenses += +e.amount || 0;
    });
    return fyMonths.map(m => ({ ...map[m.key], net: map[m.key].owned + map[m.key].brokerage - map[m.key].expenses }));
  }, [filteredTrips, filteredExpenses, fyMonths]);

  const ownedTrips = filteredTrips.filter(t => t.trip_type === 'owned');
  const brokerTrips = filteredTrips.filter(t => t.trip_type === 'brokerage');
  const totalRevenue = ownedTrips.reduce((s, t) => s + (+t.freight_amount || 0), 0);
  const totalComm = brokerTrips.reduce((s, t) => s + (+t.commission_amount || 0), 0);
  const totalExpense = filteredExpenses.reduce((s, e) => s + (+e.amount || 0), 0);
  const netProfit = totalRevenue + totalComm - totalExpense;
  const totalTrips = filteredTrips.length;

  // Expense breakdown by type
  const expenseByType = useMemo(() => {
    const map = {};
    filteredExpenses.forEach(e => {
      const type = e.expense_type || 'other';
      map[type] = (map[type] || 0) + (+e.amount || 0);
    });
    return Object.entries(map).map(([type, amount]) => ({ type, amount })).sort((a, b) => b.amount - a.amount);
  }, [filteredExpenses]);

  // Driver stats
  const driverData = drivers.map(d => {
    const dTrips = filteredTrips.filter(t => t.driver_id === d.id);
    return { name: d.name.split(' ')[0], id: d.id, trips: dTrips.length, revenue: dTrips.reduce((s, t) => s + (+t.freight_amount || 0), 0) };
  }).filter(d => d.trips > 0).sort((a, b) => b.trips - a.trips).slice(0, 8);

  // Route stats
  const routeMap = {};
  filteredTrips.forEach(t => {
    const key = `${t.from_location || '?'}→${t.to_location || '?'}`;
    if (!routeMap[key]) routeMap[key] = { route: key, trips: 0, revenue: 0 };
    routeMap[key].trips++;
    routeMap[key].revenue += +t.freight_amount || 0;
  });
  const routeData = Object.values(routeMap).sort((a, b) => b.revenue - a.revenue).slice(0, 8);

  // Truck stats
  const truckData = trucks.map(t => {
    const tTrips = filteredTrips.filter(tr => tr.truck_id === t.id);
    const tExpenses = filteredExpenses.filter(e => e.truck_id === t.id).reduce((s, e) => s + (+e.amount || 0), 0);
    return { name: t.truck_number?.slice(-6) || t.id, id: t.id, trips: tTrips.length, revenue: tTrips.reduce((s, tr) => s + (+tr.freight_amount || 0), 0), expenses: tExpenses };
  }).filter(t => t.trips > 0).sort((a, b) => b.revenue - a.revenue);

  const TABS = ['Revenue', 'Trips', 'Drivers', 'Routes', 'Fleet', 'Profit'];

  const clearFilters = () => { setTruckFilter('all'); setDriverFilter('all'); };
  const hasFilters = truckFilter !== 'all' || driverFilter !== 'all';

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}><CircularProgress /></Box>;

  return (
    <Box>
      {/* Global filters — all functional */}
      <Box sx={{ display: 'flex', gap: 1.5, mb: 2, flexWrap: 'wrap', alignItems: 'center' }}>
        <TextField select label="Financial year" size="small" value={fy} onChange={e => setFy(e.target.value)} sx={{ minWidth: 130 }}>
          {FY_OPTIONS.map(o => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
        </TextField>
        <TextField select label="Truck" size="small" value={truckFilter} onChange={e => setTruckFilter(e.target.value)} sx={{ minWidth: 160 }}>
          <MenuItem value="all">All trucks</MenuItem>
          {trucks.map(t => <MenuItem key={t.id} value={String(t.id)}>{t.truck_number}</MenuItem>)}
        </TextField>
        <TextField select label="Driver" size="small" value={driverFilter} onChange={e => setDriverFilter(e.target.value)} sx={{ minWidth: 160 }}>
          <MenuItem value="all">All drivers</MenuItem>
          {drivers.map(d => <MenuItem key={d.id} value={String(d.id)}>{d.name}</MenuItem>)}
        </TextField>
        {hasFilters && (
          <Button size="small" onClick={clearFilters} sx={{ fontSize: 11, color: '#2563eb' }}>Clear filters</Button>
        )}
        <Typography sx={{ fontSize: 11, color: '#6b7a99', ml: 'auto' }}>
          {totalTrips} trips in {FY_OPTIONS.find(o => o.value === fy)?.label}
        </Typography>
      </Box>

      {/* Summary KPIs */}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: '10px', mb: 2 }}>
        <Kpi label="Own truck revenue" value={fmtL(totalRevenue)} sub={`${ownedTrips.length} trips`} color="#2563eb" />
        <Kpi label="Brokerage commission" value={fmtL(totalComm)} sub={`${brokerTrips.length} trips`} color="#f59e0b" />
        <Kpi label="Total expenses" value={fmtL(totalExpense)} sub="Diesel, toll, other" color="#dc2626" />
        <Kpi label="Net profit" value={fmtL(netProfit)} sub="Revenue - expenses" color={netProfit >= 0 ? '#16a34a' : '#dc2626'} />
        <Kpi label="Avg revenue/trip" value={fmtL(ownedTrips.length ? totalRevenue / ownedTrips.length : 0)} sub="Own trips only" color="#7c3aed" />
      </Box>

      {/* Tab bar */}
      <Box sx={{ bgcolor: '#fff', borderRadius: '8px', border: '0.5px solid #e2e6ef', overflow: 'hidden' }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ borderBottom: '0.5px solid #e2e6ef', '& .MuiTab-root': { fontSize: 12, minHeight: 40, textTransform: 'none', color: '#6b7a99' }, '& .Mui-selected': { color: '#1a2744', fontWeight: 500 }, '& .MuiTabs-indicator': { bgcolor: '#1a2744' } }}>
          {TABS.map(t => <Tab key={t} label={t} />)}
        </Tabs>

        <Box sx={{ p: '14px' }}>

          {/* REVENUE */}
          {tab === 0 && (
            <Box>
              <Typography sx={{ fontSize: 11, fontWeight: 500, color: '#6b7a99', mb: 0.5 }}>Monthly earnings — own trucks vs brokerage commission</Typography>
              <Legend2 items={[['#1a2744', 'Own trucks'], ['#f59e0b', 'Brokerage commission']]} />
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={monthly} margin={{ top: 0, right: 0, left: -15, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#6b7a99' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#6b7a99' }} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(v, n) => [`₹${(+v).toLocaleString('en-IN')}`, n]} />
                  <Bar dataKey="owned" name="Own trucks" fill="#1a2744" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="brokerage" name="Brokerage" fill="#f59e0b" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
              {!filteredTrips.length && (
                <Typography sx={{ fontSize: 12, color: '#6b7a99', textAlign: 'center', mt: 2 }}>No trips found for this period and filters.</Typography>
              )}
            </Box>
          )}

          {/* TRIPS */}
          {tab === 1 && (
            <Box>
              <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <Box>
                  <Typography sx={{ fontSize: 11, fontWeight: 500, color: '#6b7a99', mb: 0.5 }}>Monthly trip count</Typography>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={monthly} margin={{ top: 0, right: 0, left: -15, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                      <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#6b7a99' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 10, fill: '#6b7a99' }} axisLine={false} tickLine={false} />
                      <Tooltip />
                      <Bar dataKey="trips" fill="#1a2744" radius={[3, 3, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
                <Box>
                  <Typography sx={{ fontSize: 11, fontWeight: 500, color: '#6b7a99', mb: 0.5 }}>Trip type split</Typography>
                  {totalTrips > 0 ? (
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie data={[{ name: 'Owned', value: ownedTrips.length }, { name: 'Brokerage', value: brokerTrips.length }]} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                          <Cell fill="#1a2744" /><Cell fill="#f59e0b" />
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : <Typography sx={{ fontSize: 12, color: '#6b7a99', textAlign: 'center', mt: 4 }}>No data</Typography>}
                </Box>
              </Box>
            </Box>
          )}

          {/* DRIVERS */}
          {tab === 2 && (
            <Box>
              {driverData.length > 0 ? (
                <>
                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', mb: 2 }}>
                    <Box>
                      <Typography sx={{ fontSize: 11, fontWeight: 500, color: '#6b7a99', mb: 0.5 }}>Trips per driver</Typography>
                      <ResponsiveContainer width="100%" height={Math.max(160, driverData.length * 40 + 60)}>
                        <BarChart data={driverData} layout="vertical" margin={{ top: 0, right: 10, left: 10, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                          <XAxis type="number" tick={{ fontSize: 10, fill: '#6b7a99' }} axisLine={false} tickLine={false} />
                          <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: '#374151' }} axisLine={false} tickLine={false} width={65} />
                          <Tooltip />
                          <Bar dataKey="trips" fill="#1a2744" radius={[0, 3, 3, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </Box>
                    <Box>
                      <Typography sx={{ fontSize: 11, fontWeight: 500, color: '#6b7a99', mb: 0.5 }}>Revenue by driver</Typography>
                      <ResponsiveContainer width="100%" height={Math.max(160, driverData.length * 40 + 60)}>
                        <BarChart data={driverData} layout="vertical" margin={{ top: 0, right: 10, left: 10, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                          <XAxis type="number" tick={{ fontSize: 10, fill: '#6b7a99' }} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} axisLine={false} tickLine={false} />
                          <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: '#374151' }} axisLine={false} tickLine={false} width={65} />
                          <Tooltip formatter={v => [`₹${(+v).toLocaleString('en-IN')}`, '']} />
                          <Bar dataKey="revenue" fill="#2563eb" radius={[0, 3, 3, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </Box>
                  </Box>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead><tr style={{ background: '#fafbfc' }}>{['Driver', 'FY trips', 'Revenue generated', 'Avg/trip', 'KM pay', 'Base salary', 'Total cost'].map(h => <th key={h} style={{ padding: '7px 12px', textAlign: 'left', fontSize: 11, fontWeight: 500, color: '#6b7a99', borderBottom: '0.5px solid #e2e6ef' }}>{h}</th>)}</tr></thead>
                    <tbody>
                      {driverData.map(d => {
                        const drv = drivers.find(dr => dr.id === d.id) || {};
                        const kmPay = filteredTrips.filter(t => t.driver_id === d.id).reduce((s, t) => s + (+t.driver_extra_pay || 0), 0);
                        const baseSal = +(drv.base_salary || 0);
                        // Estimate: base salary × months in FY
                        const months = 12;
                        const totalSalary = drv.salary_type === 'monthly' ? baseSal * months : baseSal * d.trips;
                        const totalCost = kmPay + totalSalary;
                        return (
                          <tr key={d.id} style={{ borderBottom: '0.5px solid #e2e6ef' }}>
                            <td style={{ padding: '8px 12px', fontSize: 12, fontWeight: 500 }}>{d.name}</td>
                            <td style={{ padding: '8px 12px', fontSize: 12 }}>{d.trips}</td>
                            <td style={{ padding: '8px 12px', fontSize: 12 }}>{fmt(d.revenue)}</td>
                            <td style={{ padding: '8px 12px', fontSize: 12 }}>{fmt(d.trips ? d.revenue / d.trips : 0)}</td>
                            <td style={{ padding: '8px 12px', fontSize: 12, color: '#dc2626' }}>{kmPay > 0 ? fmt(kmPay) : '—'}</td>
                            <td style={{ padding: '8px 12px', fontSize: 12, color: '#6b7a99' }}>{baseSal > 0 ? `₹${baseSal.toLocaleString('en-IN')}/mo` : '—'}</td>
                            <td style={{ padding: '8px 12px', fontSize: 12, fontWeight: 500, color: '#dc2626' }}>{totalCost > 0 ? fmt(totalCost) : '—'}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </>
              ) : <Typography sx={{ fontSize: 12, color: '#6b7a99', textAlign: 'center', p: 4 }}>No driver trip data for this period.</Typography>}
            </Box>
          )}

          {/* ROUTES */}
          {tab === 3 && (
            <Box>
              {routeData.length > 0 ? (
                <>
                  <Typography sx={{ fontSize: 11, fontWeight: 500, color: '#6b7a99', mb: 0.5 }}>Top routes by revenue</Typography>
                  <ResponsiveContainer width="100%" height={Math.max(160, routeData.length * 40 + 60)}>
                    <BarChart data={routeData} layout="vertical" margin={{ top: 0, right: 10, left: 20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 10, fill: '#6b7a99' }} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} axisLine={false} tickLine={false} />
                      <YAxis dataKey="route" type="category" tick={{ fontSize: 11, fill: '#374151' }} axisLine={false} tickLine={false} width={100} />
                      <Tooltip formatter={v => [`₹${(+v).toLocaleString('en-IN')}`, '']} />
                      <Bar dataKey="revenue" fill="#1a2744" radius={[0, 3, 3, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                  <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 14 }}>
                    <thead><tr style={{ background: '#fafbfc' }}>{['Route', 'Trips', 'Total revenue', 'Avg per trip'].map(h => <th key={h} style={{ padding: '7px 12px', textAlign: 'left', fontSize: 11, fontWeight: 500, color: '#6b7a99', borderBottom: '0.5px solid #e2e6ef' }}>{h}</th>)}</tr></thead>
                    <tbody>
                      {routeData.map(r => (
                        <tr key={r.route} style={{ borderBottom: '0.5px solid #e2e6ef' }}>
                          <td style={{ padding: '8px 12px', fontSize: 12, fontWeight: 500 }}>{r.route}</td>
                          <td style={{ padding: '8px 12px', fontSize: 12 }}>{r.trips}</td>
                          <td style={{ padding: '8px 12px', fontSize: 12 }}>{fmt(r.revenue)}</td>
                          <td style={{ padding: '8px 12px', fontSize: 12 }}>{fmt(r.trips ? r.revenue / r.trips : 0)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              ) : <Typography sx={{ fontSize: 12, color: '#6b7a99', textAlign: 'center', p: 4 }}>No route data for this period.</Typography>}
            </Box>
          )}

          {/* FLEET */}
          {tab === 4 && (
            <Box>
              {truckData.length > 0 ? (
                <>
                  <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', mb: 2 }}>
                    <Box>
                      <Typography sx={{ fontSize: 11, fontWeight: 500, color: '#6b7a99', mb: 0.5 }}>Trips per truck</Typography>
                      <ResponsiveContainer width="100%" height={Math.max(160, truckData.length * 44 + 60)}>
                        <BarChart data={truckData} layout="vertical" margin={{ top: 0, right: 10, left: 10, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                          <XAxis type="number" tick={{ fontSize: 10, fill: '#6b7a99' }} axisLine={false} tickLine={false} />
                          <YAxis dataKey="name" type="category" tick={{ fontSize: 10, fill: '#374151' }} axisLine={false} tickLine={false} width={70} />
                          <Tooltip />
                          <Bar dataKey="trips" fill="#1a2744" radius={[0, 3, 3, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </Box>
                    <Box>
                      <Typography sx={{ fontSize: 11, fontWeight: 500, color: '#6b7a99', mb: 0.5 }}>Revenue per truck</Typography>
                      <ResponsiveContainer width="100%" height={Math.max(160, truckData.length * 44 + 60)}>
                        <BarChart data={truckData} layout="vertical" margin={{ top: 0, right: 10, left: 10, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
                          <XAxis type="number" tick={{ fontSize: 10, fill: '#6b7a99' }} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} axisLine={false} tickLine={false} />
                          <YAxis dataKey="name" type="category" tick={{ fontSize: 10, fill: '#374151' }} axisLine={false} tickLine={false} width={70} />
                          <Tooltip formatter={v => [`₹${(+v).toLocaleString('en-IN')}`, '']} />
                          <Bar dataKey="revenue" fill="#2563eb" radius={[0, 3, 3, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </Box>
                  </Box>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead><tr style={{ background: '#fafbfc' }}>{['Truck', 'Trips', 'Revenue', 'Expenses', 'Net'].map(h => <th key={h} style={{ padding: '7px 12px', textAlign: 'left', fontSize: 11, fontWeight: 500, color: '#6b7a99', borderBottom: '0.5px solid #e2e6ef' }}>{h}</th>)}</tr></thead>
                    <tbody>
                      {truckData.map(t => (
                        <tr key={t.id} style={{ borderBottom: '0.5px solid #e2e6ef' }}>
                          <td style={{ padding: '8px 12px', fontSize: 12, fontWeight: 500 }}>{t.name}</td>
                          <td style={{ padding: '8px 12px', fontSize: 12 }}>{t.trips}</td>
                          <td style={{ padding: '8px 12px', fontSize: 12 }}>{fmt(t.revenue)}</td>
                          <td style={{ padding: '8px 12px', fontSize: 12, color: '#dc2626' }}>{fmt(t.expenses)}</td>
                          <td style={{ padding: '8px 12px', fontSize: 12, fontWeight: 500, color: (t.revenue - t.expenses) >= 0 ? '#16a34a' : '#dc2626' }}>{fmt(t.revenue - t.expenses)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              ) : <Typography sx={{ fontSize: 12, color: '#6b7a99', textAlign: 'center', p: 4 }}>No fleet trip data for this period.</Typography>}
            </Box>
          )}

          {/* PROFIT — real calculation: revenue - expenses */}
          {tab === 5 && (
            <Box>
              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '10px', mb: 2 }}>
                <Kpi label="Total revenue" value={fmtL(totalRevenue + totalComm)} sub="Own + brokerage" color="#2563eb" />
                <Kpi label="Total expenses" value={fmtL(totalExpense)} sub="Diesel, toll, other" color="#dc2626" />
                <Kpi label="Net profit" value={fmtL(netProfit)} sub={netProfit >= 0 ? 'Profitable' : 'Loss this period'} color={netProfit >= 0 ? '#16a34a' : '#dc2626'} />
                <Kpi label="Profit margin" value={`${(totalRevenue + totalComm) > 0 ? ((netProfit / (totalRevenue + totalComm)) * 100).toFixed(1) : 0}%`} sub="Of total revenue" color="#7c3aed" />
              </Box>

              <Typography sx={{ fontSize: 11, fontWeight: 500, color: '#6b7a99', mb: 0.5 }}>Monthly revenue vs expenses vs net profit</Typography>
              <Legend2 items={[['#16a34a', 'Revenue'], ['#dc2626', 'Expenses'], ['#1a2744', 'Net profit']]} />
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={monthly.map(m => ({ ...m, revenue: m.owned + m.brokerage }))} margin={{ top: 0, right: 10, left: -15, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#6b7a99' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fill: '#6b7a99' }} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(v, n) => [`₹${(+v).toLocaleString('en-IN')}`, n]} />
                  <Line type="monotone" dataKey="revenue" name="Revenue" stroke="#16a34a" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="expenses" name="Expenses" stroke="#dc2626" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="net" name="Net profit" stroke="#1a2744" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>

              {expenseByType.length > 0 && (
                <Box sx={{ mt: 3 }}>
                  <Typography sx={{ fontSize: 11, fontWeight: 500, color: '#6b7a99', mb: 1 }}>Expense breakdown by category</Typography>
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead><tr style={{ background: '#fafbfc' }}>{['Category', 'Amount', '% of total expense'].map(h => <th key={h} style={{ padding: '7px 12px', textAlign: 'left', fontSize: 11, fontWeight: 500, color: '#6b7a99', borderBottom: '0.5px solid #e2e6ef' }}>{h}</th>)}</tr></thead>
                    <tbody>
                      {expenseByType.map(e => (
                        <tr key={e.type} style={{ borderBottom: '0.5px solid #e2e6ef' }}>
                          <td style={{ padding: '8px 12px', fontSize: 12, fontWeight: 500, textTransform: 'capitalize' }}>{e.type}</td>
                          <td style={{ padding: '8px 12px', fontSize: 12 }}>{fmt(e.amount)}</td>
                          <td style={{ padding: '8px 12px', fontSize: 12 }}>{totalExpense > 0 ? ((e.amount / totalExpense) * 100).toFixed(1) : 0}%</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </Box>
              )}
            </Box>
          )}

        </Box>
      </Box>
    </Box>
  );
}
