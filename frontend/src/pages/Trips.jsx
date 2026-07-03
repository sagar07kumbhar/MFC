import React, { useEffect, useState, useCallback } from 'react';
import {
  Box, Typography, Button, CircularProgress, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField, MenuItem, Grid, Alert, IconButton
} from '@mui/material';
import { Add, Delete, LockOutlined, Refresh } from '@mui/icons-material';
import api from '../utils/api';
import { useToast } from '../components/Toast';
import usePermissions from '../hooks/usePermissions';
import { toDateStr, displayDate, todayStr } from '../utils/dateUtils';

// ── helpers ───────────────────────────────────────────────────────────────────
const fmt = n => `₹${(+n || 0).toLocaleString('en-IN')}`;
const num = v => isNaN(+v) ? 0 : +v;

const STATUS_COLORS = {
  planned: { bg: '#f1f5f9', color: '#475569' },
  in_progress: { bg: '#dbeafe', color: '#1e40af' },
  completed: { bg: '#dcfce7', color: '#166534' },
  cancelled: { bg: '#fee2e2', color: '#991b1b' },
};

const EXPENSE_TYPES = [
  { value: 'diesel', label: 'Diesel' },
  { value: 'toll', label: 'Toll' },
  { value: 'rto', label: 'RTO / Border' },
  { value: 'repair', label: 'Breakdown / Repair' },
  { value: 'driver_allowance', label: 'Driver allowance' },
  { value: 'other', label: 'Other' },
];

const BLANK_OWNED = () => ({
  trip_type: 'owned', trip_number: '', lr_number: '', trip_date: todayStr(),
  truck_id: '', driver_id: '', consignee_id: '',
  from_location: '', to_location: '', distance_km: '', weight_tons: '',
  freight_amount: '', advance_paid: '', final_settlement: 0, balance_due: '',
  discount_amount: 0, discount_reason: '',
  detention_charges: '', kata_charges: '', loading_charges: '', unloading_charges: '',
  gst_type: 'exempt', gst_rate: '', status: 'planned', notes: '',
});

const BLANK_BROKER = () => ({
  trip_type: 'brokerage', trip_number: '', lr_number: '', trip_date: todayStr(),
  broker_owner_name: '', broker_owner_phone: '', broker_truck_number: '', broker_driver_name: '',
  commission_percent: 5, broker_advance_paid: '', broker_payment_status: 'pending',
  consignee_id: '', from_location: '', to_location: '', distance_km: '', weight_tons: '',
  freight_amount: '', advance_paid: '', final_settlement: 0, balance_due: '',
  discount_amount: 0, discount_reason: '',
  gst_type: 'exempt', gst_rate: '', status: 'planned', notes: '',
});

// ── Validation ────────────────────────────────────────────────────────────────
function validate(form) {
  const e = {};
  if (!form.lr_number?.trim()) e.lr_number = 'LR number required';
  if (!form.trip_date) e.trip_date = 'Date required';
  if (!form.from_location?.trim()) e.from_location = 'From location required';
  if (!form.to_location?.trim()) e.to_location = 'To location required';
  if (!form.freight_amount || num(form.freight_amount) <= 0)
    e.freight_amount = 'Freight amount required';
  if (form.trip_type === 'owned') {
    if (!form.truck_id) e.truck_id = 'Select a truck';
    if (!form.driver_id) e.driver_id = 'Select a driver';
  }
  if (form.trip_type === 'brokerage') {
    if (!form.broker_owner_name?.trim())
      e.broker_owner_name = 'Owner name is required';
    if (!form.broker_owner_phone?.trim())
      e.broker_owner_phone = 'Owner phone is required';
    else if (!/^[6-9]\d{9}$/.test(form.broker_owner_phone.trim()))
      e.broker_owner_phone = 'Enter valid 10-digit mobile';
    if (!form.broker_truck_number?.trim())
      e.broker_truck_number = 'Truck number required';
    if (!form.commission_percent || num(form.commission_percent) <= 0)
      e.commission_percent = 'Commission % required';
  }
  return e;
}

const Badge = ({ label, bg, color }) => (
  <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 20, fontSize: 11, fontWeight: 500, background: bg || '#f1f5f9', color: color || '#475569' }}>{label}</span>
);

function Row({ label, value, valueColor, bold }) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', py: '4px', fontSize: bold ? 14 : 12 }}>
      <span style={{ color: 'rgba(255,255,255,0.6)' }}>{label}</span>
      <span style={{ color: valueColor || '#fff', fontWeight: bold ? 700 : 400 }}>{value}</span>
    </Box>
  );
}

// ═════════════════════════════════════════════════════════════════════════════
export default function Trips() {
  const [trips, setTrips] = useState([]);
  const [trucks, setTrucks] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [consignees, setConsignees] = useState([]);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatus] = useState('all');
  const [consigneeFilter, setCons] = useState('');
  const [vehicleFilter, setVehicle] = useState('');
  const [balanceFilter, setBalance] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortCol, setSortCol] = useState('trip_date');
  const [sortDir, setSortDir] = useState('desc');
  const [driverPayRate, setDriverPayRate] = useState(5); // default fallback, synced from Settings
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(25);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(BLANK_OWNED());
  const [expenses, setExpenses] = useState([]);
  const [activeTab, setActiveTab] = useState('owned');
  const [editing, setEditing] = useState(null);
  const [lrLoading, setLrLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const showToast = useToast();
  const { can, isAdmin, isStaff1 } = usePermissions();

  const showFreightInList = can('show_freight_in_list');
  const showFreightInForm = can('show_freight_amount');
  const canDelete = can('can_delete_trip');

  // ── load ──────────────────────────────────────────────────────────────────
  const load = useCallback(async () => {
    try { const r = await api.get('/trips?limit=500'); setTrips(r.data.data || []); } catch { }
  }, []);

  useEffect(() => {
    load();
    api.get('/trucks').then(r => setTrucks(r.data || [])).catch(() => { });
    api.get('/drivers').then(r => setDrivers(r.data || [])).catch(() => { });
    api.get('/consignees').then(r => setConsignees(r.data || [])).catch(() => { });
    api.get('/settings').then(r => {
      if (r.data?.driver_pay_per_km) setDriverPayRate(+r.data.driver_pay_per_km);
    }).catch(() => { });
  }, []);

  // ── open form ─────────────────────────────────────────────────────────────
  const openForm = async (trip = null, type = 'owned') => {
    setErrors({}); setTouched({});
    if (trip) {
      setEditing(trip.id);
      setActiveTab(trip.trip_type || 'owned');
      setForm({
        ...trip,
        trip_date: toDateStr(trip.trip_date),
        truck_id: trip.truck_id ? String(trip.truck_id) : '',
        driver_id: trip.driver_id ? String(trip.driver_id) : '',
        consignee_id: trip.consignee_id ? String(trip.consignee_id) : '',
        freight_amount: trip.freight_amount ?? '',
        advance_paid: trip.advance_paid ?? '',
        final_settlement: trip.final_settlement ?? 0,
        balance_due: trip.balance_due ?? '',
        discount_amount: trip.discount_amount ?? 0,
        discount_reason: trip.discount_reason || '',
        detention_charges: trip.detention_charges ?? '',
        kata_charges: trip.kata_charges ?? '',
        loading_charges: trip.loading_charges ?? '',
        unloading_charges: trip.unloading_charges ?? '',
        distance_km: trip.distance_km ?? '',
        weight_tons: trip.weight_tons ?? '',
        broker_advance_paid: trip.broker_advance_paid ?? '',
        commission_percent: trip.commission_percent ?? 5,
        broker_owner_phone: trip.broker_owner_phone || '',
        gst_rate: trip.gst_rate ?? '',
      });
      // Load existing expenses
      try {
        const r = await api.get(`/trip-expenses?trip_id=${trip.id}`);
        setExpenses((r.data || []).map(e => ({
          ...e, expense_date: toDateStr(e.expense_date),
        })));
      } catch { setExpenses([]); }
    } else {
      setEditing(null); setExpenses([]);
      setActiveTab(type);
      setLrLoading(true);
      let lr_number = '';
      try { const r = await api.get('/trips/next-lr'); lr_number = r.data.lr_number; } catch { }
      finally { setLrLoading(false); }
      const blank = type === 'owned' ? BLANK_OWNED() : BLANK_BROKER();
      setForm({ ...blank, trip_number: `TRIP-${Date.now().toString().slice(-6)}`, lr_number });
    }
    setOpen(true);
  };

  const switchTab = t => {
    setActiveTab(t); setErrors({}); setTouched({}); setExpenses([]);
    const blank = t === 'owned' ? BLANK_OWNED() : BLANK_BROKER();
    setForm(p => ({ ...blank, trip_number: p.trip_number, lr_number: p.lr_number, trip_date: p.trip_date, consignee_id: p.consignee_id }));
  };

  // ── field helpers ─────────────────────────────────────────────────────────
  const f = (k, v) => {
    setForm(p => {
      const updated = { ...p, [k]: v };
      // Auto-recalculate balance_due whenever any billing field changes
      if (['freight_amount', 'advance_paid', 'detention_charges', 'kata_charges',
        'loading_charges', 'unloading_charges', 'gst_rate'].includes(k)) {
        const fr = +(updated.freight_amount) || 0;
        const det = (+(updated.detention_charges) || 0)
          + (+(updated.kata_charges) || 0)
          + (+(updated.loading_charges) || 0)
          + (+(updated.unloading_charges) || 0);
        const gst = (+(updated.gst_rate) || 0) > 0 ? fr * (+(updated.gst_rate) || 0) / 100 : 0;
        const adv = +(updated.advance_paid) || 0;
        const disc = +(updated.discount_amount) || 0;
        updated.balance_due = Math.max(0, fr + det + gst - adv - disc);
      }
      return updated;
    });
    if (touched[k]) setErrors(validate({ ...form, [k]: v }));
  };
  const blur = k => { setTouched(p => ({ ...p, [k]: true })); setErrors(validate(form)); };

  // ── expense rows ──────────────────────────────────────────────────────────
  const addExp = () => setExpenses(p => [...p, { expense_type: 'diesel', amount: '', description: '', expense_date: toDateStr(form.trip_date) }]);
  const updExp = (i, k, v) => setExpenses(p => p.map((e, idx) => idx === i ? { ...e, [k]: v } : e));
  const delExp = i => setExpenses(p => p.filter((_, idx) => idx !== i));
  const totalExp = expenses.reduce((s, e) => s + num(e.amount), 0);

  // ── live calc ─────────────────────────────────────────────────────────────
  const ownedCalc = () => {
    const fr = num(form.freight_amount);
    const det = num(form.detention_charges) + num(form.kata_charges)
      + num(form.loading_charges) + num(form.unloading_charges);
    const gst = num(form.gst_rate) > 0 ? (fr * num(form.gst_rate) / 100) : 0;
    const ext = totalExp;
    // When editing: use the driver_extra_pay actually stored in DB for this trip
    // (locked at the rate that applied when it was saved — never recalculated with today's rate)
    // When adding new: calculate live using the current Settings rate
    const drv = editing && form.driver_extra_pay !== undefined && form.driver_extra_pay !== ''
      ? num(form.driver_extra_pay)
      : num(form.distance_km) * driverPayRate;
    const billable = fr + det + gst;
    const finalSettle = num(form.final_settlement) || 0;
    // Discount is only ever set from the Invoices page — read-only here
    const discount = num(form.discount_amount) || 0;
    const due = editing && form.balance_due !== ''
      ? num(form.balance_due)
      : Math.max(0, billable - num(form.advance_paid) - finalSettle - discount);
    // Discount is money that was never collected, so it reduces actual earnings
    const net = fr - det - ext - drv - discount;
    return { fr, det, gst, ext, drv, billable, due, net, discount };
  };

  const brokerCalc = () => {
    const fr = num(form.freight_amount);
    const pct = num(form.commission_percent);
    const comm = +(fr * pct / 100).toFixed(2);
    const owed = fr - comm;
    return {
      fr, pct, comm, owed,
      due: Math.max(0, fr - num(form.advance_paid)),
      ownerRem: owed - num(form.broker_advance_paid),
    };
  };

  // ── save ──────────────────────────────────────────────────────────────────
  const save = async () => {
    const at = {}; Object.keys(form).forEach(k => at[k] = true); setTouched(at);
    const errs = validate(form); setErrors(errs);
    if (Object.keys(errs).length > 0) {
      showToast('Fix the highlighted errors before saving', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        // Only send expenses for owned trips
        expenses: form.trip_type === 'owned' ? expenses.filter(e => num(e.amount) > 0) : [],
      };
      const res = editing
        ? await api.put(`/trips/${editing}`, payload)
        : await api.post('/trips', payload);

      setOpen(false);
      await load(); // refresh list immediately

      if (!editing) {
        if (res.data?.invoice_number) {
          const msg = form.trip_type === 'brokerage'
            ? `Brokerage trip saved! Invoice ${res.data.invoice_number} generated for consignee + owner ledger entry created`
            : `Trip saved! Invoice ${res.data.invoice_number} auto-generated`;
          showToast(msg, 'success');
        } else {
          showToast('Trip saved', 'success');
        }
      } else {
        showToast('Trip updated', 'success');
      }
    } catch (e) {
      showToast(e.response?.data?.error || 'Failed to save trip. Try again.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const del = async id => {
    if (!confirm('Delete this trip? The linked invoice will also be removed.')) return;
    try { await api.delete(`/trips/${id}`); await load(); showToast('Trip deleted', 'success'); }
    catch { showToast('Failed to delete', 'error'); }
  };

  // ── sort handler ──────────────────────────────────────────────────────────
  const handleSort = col => {
    if (sortCol === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortCol(col); setSortDir('asc'); }
    setPage(0);
  };

  // ── clear all filters ─────────────────────────────────────────────────────
  const clearFilters = () => {
    setFilter('all'); setSearch(''); setStatus('all');
    setCons(''); setVehicle(''); setBalance('all');
    setDateFrom(''); setDateTo(''); setPage(0);
  };

  const hasFilters = filter !== 'all' || search || statusFilter !== 'all' ||
    consigneeFilter || vehicleFilter || balanceFilter !== 'all' || dateFrom || dateTo;

  // ── filter + sort + paginate ──────────────────────────────────────────────
  const filtered = trips
    .filter(t => {
      if (filter !== 'all' && t.trip_type !== filter) return false;
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (consigneeFilter && String(t.consignee_id) !== consigneeFilter) return false;
      if (vehicleFilter && (t.truck_id ? String(t.truck_id) !== vehicleFilter : true) && !t.broker_truck_number?.toLowerCase().includes(vehicleFilter.toLowerCase())) return false;
      if (balanceFilter === 'pending' && !(+t.balance_due > 0)) return false;
      if (balanceFilter === 'paid' && +t.balance_due > 0) return false;
      if (dateFrom && t.trip_date < dateFrom) return false;
      if (dateTo && t.trip_date > dateTo) return false;
      if (search) {
        const q = search.toLowerCase();
        return (t.lr_number || '').toLowerCase().includes(q) ||
          (t.from_location || '').toLowerCase().includes(q) ||
          (t.to_location || '').toLowerCase().includes(q) ||
          (t.consignee_name || '').toLowerCase().includes(q) ||
          (t.truck_number || '').toLowerCase().includes(q) ||
          (t.broker_truck_number || '').toLowerCase().includes(q);
      }
      return true;
    })
    .sort((a, b) => {
      let av, bv;
      switch (sortCol) {
        case 'lr_number': av = a.lr_number || ''; bv = b.lr_number || ''; break;
        case 'trip_date': av = a.trip_date || ''; bv = b.trip_date || ''; break;
        case 'consignee': av = a.consignee_name || ''; bv = b.consignee_name || ''; break;
        case 'freight': av = +a.freight_amount || 0; bv = +b.freight_amount || 0; break;
        case 'total_bill':
          av = (+a.freight_amount || 0) + (+a.detention_charges || 0) + (+a.kata_charges || 0) + (+a.loading_charges || 0) + (+a.unloading_charges || 0) + (+a.gst_amount || 0);
          bv = (+b.freight_amount || 0) + (+b.detention_charges || 0) + (+b.kata_charges || 0) + (+b.loading_charges || 0) + (+b.unloading_charges || 0) + (+b.gst_amount || 0);
          break;
        case 'balance_due': av = +a.balance_due || 0; bv = +b.balance_due || 0; break;
        default: av = a.trip_date || ''; bv = b.trip_date || '';
      }
      const cmp = typeof av === 'string' ? av.localeCompare(bv) : av - bv;
      return sortDir === 'asc' ? cmp : -cmp;
    });

  const totalFiltered = filtered.length;
  const paginated = filtered.slice(page * rowsPerPage, (page + 1) * rowsPerPage);
  const totalPages = Math.ceil(totalFiltered / rowsPerPage);

  const SortIcon = ({ col }) => {
    if (sortCol !== col) return <span style={{ color: '#d1d5db', marginLeft: 3, fontSize: 9 }}>↕</span>;
    return <span style={{ color: '#1a2744', marginLeft: 3, fontSize: 9 }}>{sortDir === 'asc' ? '▲' : '▼'}</span>;
  };

  const cols = [
    'LR No.', 'Date', 'Route', 'Type', 'Vehicle', 'Consignee',
    ...(showFreightInList ? ['Freight', 'Extra', 'Total bill', 'Initial advance', 'Final settle', 'Balance due'] : []),
    'Status', '',
  ];

  // ── render ────────────────────────────────────────────────────────────────
  return (
    <Box>
      {/* Top bar */}
      <Box sx={{ bgcolor: '#fff', borderRadius: '8px 8px 0 0', border: '0.5px solid #e2e6ef', borderBottom: 'none', p: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Typography sx={{ fontSize: 14, fontWeight: 500 }}>Trips</Typography>
          <Typography sx={{ fontSize: 11, color: '#6b7a99' }}>
            {hasFilters ? `${totalFiltered} of ${trips.length}` : trips.length} trips
          </Typography>
          <IconButton size="small" onClick={load} title="Refresh" sx={{ color: '#6b7a99' }}><Refresh fontSize="small" /></IconButton>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button size="small" variant="outlined" startIcon={<Add />} onClick={() => openForm(null, 'owned')}
            sx={{ fontSize: 11.5, borderColor: '#2563eb', color: '#2563eb' }}>Own trip</Button>
          {isAdmin && (
            <Button size="small" variant="contained" startIcon={<Add />} onClick={() => openForm(null, 'brokerage')}
              sx={{ fontSize: 11.5, bgcolor: '#f59e0b', '&:hover': { bgcolor: '#d97706' } }}>Brokerage trip</Button>
          )}
        </Box>
      </Box>

      {/* Filter bar */}
      <Box sx={{ bgcolor: '#fafbfc', border: '0.5px solid #e2e6ef', borderTop: 'none', borderBottom: 'none', p: '8px 14px', display: 'flex', gap: 1, flexWrap: 'wrap', alignItems: 'center' }}>
        {/* Search */}
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, bgcolor: '#fff', border: '0.5px solid #e2e6ef', borderRadius: '6px', px: 1, py: 0.5, minWidth: 190 }}>
          <span style={{ fontSize: 13, color: '#9ca3af' }}>🔍</span>
          <input
            value={search} onChange={e => { setSearch(e.target.value); setPage(0); }}
            placeholder="LR no., consignee, route..."
            style={{ border: 'none', outline: 'none', background: 'transparent', fontSize: 11, color: 'var(--text-primary)', width: 150 }}
          />
          {search && <span onClick={() => setSearch('')} style={{ cursor: 'pointer', fontSize: 12, color: '#9ca3af' }}>×</span>}
        </Box>

        {/* Type */}
        <select value={filter} onChange={e => { setFilter(e.target.value); setPage(0); }}
          style={{ padding: '4px 8px', border: '0.5px solid #e2e6ef', borderRadius: 6, fontSize: 11, background: '#fff', outline: 'none', color: '#374151' }}>
          <option value="all">All types</option>
          <option value="owned">Owned</option>
          <option value="brokerage">Brokerage</option>
        </select>

        {/* Status */}
        <select value={statusFilter} onChange={e => { setStatus(e.target.value); setPage(0); }}
          style={{ padding: '4px 8px', border: '0.5px solid #e2e6ef', borderRadius: 6, fontSize: 11, background: '#fff', outline: 'none', color: '#374151' }}>
          <option value="all">All status</option>
          <option value="planned">Planned</option>
          <option value="in_progress">In progress</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>

        {/* Consignee */}
        <select value={consigneeFilter} onChange={e => { setCons(e.target.value); setPage(0); }}
          style={{ padding: '4px 8px', border: '0.5px solid #e2e6ef', borderRadius: 6, fontSize: 11, background: '#fff', outline: 'none', color: '#374151', maxWidth: 140 }}>
          <option value="">All consignees</option>
          {consignees.map(c => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
        </select>

        {/* Vehicle */}
        <select value={vehicleFilter} onChange={e => { setVehicle(e.target.value); setPage(0); }}
          style={{ padding: '4px 8px', border: '0.5px solid #e2e6ef', borderRadius: 6, fontSize: 11, background: '#fff', outline: 'none', color: '#374151', maxWidth: 140 }}>
          <option value="">All vehicles</option>
          {trucks.map(t => <option key={t.id} value={String(t.id)}>{t.truck_number}</option>)}
        </select>

        {/* Balance */}
        <select value={balanceFilter} onChange={e => { setBalance(e.target.value); setPage(0); }}
          style={{ padding: '4px 8px', border: '0.5px solid #e2e6ef', borderRadius: 6, fontSize: 11, background: '#fff', outline: 'none', color: '#374151' }}>
          <option value="all">All balances</option>
          <option value="pending">Balance pending</option>
          <option value="paid">Fully paid</option>
        </select>

        {/* Date from */}
        <input type="date" value={dateFrom} onChange={e => { setDateFrom(e.target.value); setPage(0); }}
          style={{ padding: '4px 8px', border: '0.5px solid #e2e6ef', borderRadius: 6, fontSize: 11, background: '#fff', outline: 'none', color: '#374151' }} />
        <input type="date" value={dateTo} onChange={e => { setDateTo(e.target.value); setPage(0); }}
          style={{ padding: '4px 8px', border: '0.5px solid #e2e6ef', borderRadius: 6, fontSize: 11, background: '#fff', outline: 'none', color: '#374151' }} />

        {/* Clear */}
        {hasFilters && (
          <Box component="span" onClick={clearFilters}
            sx={{ fontSize: 11, color: '#2563eb', cursor: 'pointer', px: 1, py: 0.5, border: '0.5px solid #bfdbfe', borderRadius: '6px', bgcolor: '#eff6ff', '&:hover': { bgcolor: '#dbeafe' } }}>
            Clear filters
          </Box>
        )}

        {/* Rows per page */}
        <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 0.8 }}>
          <Typography sx={{ fontSize: 11, color: '#6b7a99' }}>Per page</Typography>
          <select value={rowsPerPage} onChange={e => { setRowsPerPage(+e.target.value); setPage(0); }}
            style={{ padding: '4px 6px', border: '0.5px solid #e2e6ef', borderRadius: 6, fontSize: 11, background: '#fff', outline: 'none', width: 55 }}>
            {[10, 25, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
          </select>
        </Box>
      </Box>

      {isStaff1 && (
        <Box sx={{ bgcolor: '#eff6ff', border: '0.5px solid #bfdbfe', borderTop: 'none', p: '7px 14px', display: 'flex', alignItems: 'center', gap: 1 }}>
          <LockOutlined sx={{ fontSize: 14, color: '#2563eb' }} />
          <Typography sx={{ fontSize: 11, color: '#1e40af' }}>Financial data (freight, advance, balance) is hidden. Contact admin for access.</Typography>
        </Box>
      )}

      {/* Table */}
      <Box sx={{ bgcolor: '#fff', border: '0.5px solid #e2e6ef', borderTop: 'none', borderRadius: '0 0 8px 8px', overflow: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 720 }}>
          <thead>
            {showFreightInList && (
              <tr>
                <th colSpan={6} style={{ padding: '3px 10px', fontSize: 9, fontWeight: 500, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '0.5px solid #e2e6ef', background: '#fafbfc', textAlign: 'center' }}>Trip details</th>
                <th colSpan={3} style={{ padding: '3px 10px', fontSize: 9, fontWeight: 500, color: '#1e40af', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '0.5px solid #e2e6ef', background: '#eff6ff', borderLeft: '1.5px solid #bfdbfe', textAlign: 'center' }}>Billing</th>
                <th colSpan={3} style={{ padding: '3px 10px', fontSize: 9, fontWeight: 500, color: '#166534', textTransform: 'uppercase', letterSpacing: '0.05em', borderBottom: '0.5px solid #e2e6ef', background: '#f0fdf4', borderLeft: '1.5px solid #86efac', textAlign: 'center' }}>Payment received</th>
                <th colSpan={2} style={{ padding: '3px 10px', borderBottom: '0.5px solid #e2e6ef', background: '#fafbfc' }}></th>
              </tr>
            )}
            <tr style={{ background: '#fafbfc' }}>
              {cols.map((h, i) => {
                const isFirstBilling = showFreightInList && h === 'Freight';
                const isFirstPayment = showFreightInList && h === 'Initial advance';
                const isLeftAlign = ['LR No.', 'Route', 'Consignee'].includes(h);
                const sortMap = { 'LR No.': 'lr_number', 'Date': 'trip_date', 'Consignee': 'consignee', 'Freight': 'freight', 'Total bill': 'total_bill', 'Balance due': 'balance_due' };
                const colKey = sortMap[h];
                return (
                  <th key={h}
                    onClick={colKey ? () => handleSort(colKey) : undefined}
                    style={{
                      padding: '8px 10px',
                      textAlign: isLeftAlign ? 'left' : 'center',
                      fontSize: 11, fontWeight: 500, color: sortCol === colKey ? '#1a2744' : '#6b7a99',
                      borderBottom: '0.5px solid #e2e6ef', whiteSpace: 'nowrap',
                      cursor: colKey ? 'pointer' : 'default',
                      userSelect: 'none',
                      ...(isFirstBilling ? { borderLeft: '1.5px solid #bfdbfe', background: '#f8faff' } : {}),
                      ...(isFirstPayment ? { borderLeft: '1.5px solid #86efac', background: '#f8fdf9' } : {}),
                    }}>
                    {h}{colKey && <SortIcon col={colKey} />}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {paginated.map(t => (
              <tr key={t.id}
                onMouseEnter={e => e.currentTarget.style.background = '#f8f9fc'}
                onMouseLeave={e => e.currentTarget.style.background = '#fff'}
                style={{ borderBottom: '0.5px solid #e2e6ef' }}>
                <td style={{ padding: '9px 10px', fontWeight: 500, fontSize: 11, textAlign: 'left' }}>{t.lr_number || t.trip_number}</td>
                <td style={{ padding: '9px 10px', fontSize: 11, textAlign: 'center', color: '#6b7a99' }}>
                  <div style={{ fontSize: 11, fontWeight: 400, color: 'var(--text-primary)' }}>{displayDate(t.trip_date, { day: '2-digit', month: 'short' })}</div>
                  <div style={{ fontSize: 11, fontWeight: 400, color: '#6b7a99', marginTop: 2 }}>{displayDate(t.trip_date, { year: 'numeric' })}</div>
                </td>
                <td style={{ padding: '9px 10px', fontSize: 11, textAlign: 'left' }}>{t.from_location} → {t.to_location}</td>
                <td style={{ padding: '9px 10px', textAlign: 'center' }}>
                  <Badge label={t.trip_type} bg={t.trip_type === 'owned' ? '#dbeafe' : '#fef3c7'} color={t.trip_type === 'owned' ? '#1e40af' : '#92400e'} />
                </td>
                <td style={{ padding: '9px 10px', fontSize: 11, color: '#6b7a99', textAlign: 'center' }}>{t.truck_number || t.broker_truck_number || '—'}</td>
                <td style={{ padding: '9px 10px', fontSize: 11, textAlign: 'left' }}>{t.consignee_name || '—'}</td>
                {showFreightInList && (() => {
                  const extra = (+(t.detention_charges) || 0) + (+(t.kata_charges) || 0) + (+(t.loading_charges) || 0) + (+(t.unloading_charges) || 0) + (+(t.gst_amount) || 0);
                  const totalBill = (+(t.freight_amount) || 0) + extra;
                  const parts = [
                    +(t.detention_charges) > 0 ? 'Det' : '',
                    +(t.kata_charges) > 0 ? 'Kata' : '',
                    +(t.loading_charges) > 0 ? 'Load' : '',
                    +(t.unloading_charges) > 0 ? 'Unload' : '',
                    +(t.gst_amount) > 0 ? 'GST' : '',
                  ].filter(Boolean);

                  return <>
                    {/* Freight */}
                    <td style={{ padding: '9px 10px', fontSize: 11, textAlign: 'center', borderLeft: '1.5px solid #bfdbfe' }}>
                      {fmt(t.freight_amount)}
                      {t.trip_type === 'brokerage' && <div style={{ fontSize: 9, color: '#92400e', marginTop: 2 }}>Comm: {fmt(t.commission_amount)}</div>}
                    </td>
                    {/* Extra */}
                    <td style={{ padding: '9px 10px', fontSize: 11, textAlign: 'center', color: '#6b7a99', whiteSpace: 'nowrap' }}>
                      {extra > 0 ? <>
                        <div style={{ fontWeight: 400, color: 'var(--text-primary)' }}>{fmt(extra)}</div>
                        <div style={{ fontSize: 9, color: '#6b7a99', marginTop: 2 }}>{parts.join(' + ')}</div>
                      </> : '—'}
                    </td>
                    {/* Total bill */}
                    <td style={{ padding: '9px 10px', fontSize: 11, textAlign: 'center', fontWeight: 500 }}>
                      {fmt(totalBill)}
                    </td>
                    {/* Initial advance */}
                    <td style={{ padding: '9px 10px', fontSize: 11, textAlign: 'center', borderLeft: '1.5px solid #86efac' }}>
                      {fmt(t.advance_paid)}
                    </td>
                    {/* Final settlement */}
                    <td style={{ padding: '9px 10px', fontSize: 11, textAlign: 'center' }}>
                      {+(t.final_settlement) > 0
                        ? <><span style={{ color: '#16a34a' }}>{fmt(t.final_settlement)}</span><div style={{ fontSize: 9, color: '#16a34a', marginTop: 2 }}>settled</div></>
                        : <span style={{ color: '#6b7a99' }}>—</span>}
                    </td>
                    {/* Balance due */}
                    <td style={{ padding: '9px 10px', fontSize: 11, textAlign: 'center', fontWeight: +t.balance_due > 0 ? 500 : 400, color: +t.balance_due > 0 ? '#d97706' : '#16a34a' }}>
                      {+t.balance_due > 0
                        ? fmt(t.balance_due)
                        : (+(t.discount_amount) > 0
                          ? <><span>—</span><div style={{ fontSize: 9, color: '#b45309', marginTop: 2 }}>{fmt(t.discount_amount)} discounted</div></>
                          : '—')}
                    </td>
                  </>;
                })()}
                <td style={{ padding: '9px 10px', textAlign: 'center' }}>
                  <Badge label={t.status.replace('_', ' ')} {...STATUS_COLORS[t.status]} />
                </td>
                <td style={{ padding: '9px 10px', whiteSpace: 'nowrap', textAlign: 'center' }}>
                  <button onClick={() => openForm(t, t.trip_type)} style={{ marginRight: 4, padding: '3px 8px', border: '0.5px solid #e2e6ef', borderRadius: 4, fontSize: 11, cursor: 'pointer', background: '#fff' }}>Edit</button>
                  {canDelete && <button onClick={() => del(t.id)} style={{ padding: '3px 8px', border: '0.5px solid #fca5a5', borderRadius: 4, fontSize: 11, cursor: 'pointer', background: '#fff', color: '#dc2626' }}>Del</button>}
                </td>
              </tr>
            ))}
            {!paginated.length && <tr><td colSpan={cols.length} style={{ padding: '32px', textAlign: 'center', color: '#6b7a99', fontSize: 12 }}>
              {hasFilters ? 'No trips match your filters.' : 'No trips found.'}
            </td></tr>}
          </tbody>
        </table>
        {/* Pagination footer */}
        {totalFiltered > rowsPerPage && (
          <Box sx={{ p: '10px 14px', borderTop: '0.5px solid #e2e6ef', display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: '#fafbfc' }}>
            <Typography sx={{ fontSize: 11, color: '#6b7a99' }}>
              Showing {page * rowsPerPage + 1}–{Math.min((page + 1) * rowsPerPage, totalFiltered)} of {totalFiltered} trips
              {hasFilters && ` (filtered from ${trips.length})`}
            </Typography>
            <Box sx={{ display: 'flex', gap: 0.5 }}>
              <button onClick={() => setPage(0)} disabled={page === 0} style={{ padding: '3px 7px', border: '0.5px solid #e2e6ef', borderRadius: 4, fontSize: 11, cursor: page === 0 ? 'default' : 'pointer', background: '#fff', opacity: page === 0 ? 0.4 : 1 }}>«</button>
              <button onClick={() => setPage(p => p - 1)} disabled={page === 0} style={{ padding: '3px 7px', border: '0.5px solid #e2e6ef', borderRadius: 4, fontSize: 11, cursor: page === 0 ? 'default' : 'pointer', background: '#fff', opacity: page === 0 ? 0.4 : 1 }}>‹</button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const start = Math.max(0, Math.min(page - 2, totalPages - 5));
                const p = start + i;
                return (
                  <button key={p} onClick={() => setPage(p)}
                    style={{ padding: '3px 8px', border: '0.5px solid #e2e6ef', borderRadius: 4, fontSize: 11, cursor: 'pointer', background: page === p ? '#1a2744' : '#fff', color: page === p ? '#fff' : '#374151', fontWeight: page === p ? 500 : 400 }}>
                    {p + 1}
                  </button>
                );
              })}
              <button onClick={() => setPage(p => p + 1)} disabled={page >= totalPages - 1} style={{ padding: '3px 7px', border: '0.5px solid #e2e6ef', borderRadius: 4, fontSize: 11, cursor: page >= totalPages - 1 ? 'default' : 'pointer', background: '#fff', opacity: page >= totalPages - 1 ? 0.4 : 1 }}>›</button>
              <button onClick={() => setPage(totalPages - 1)} disabled={page >= totalPages - 1} style={{ padding: '3px 7px', border: '0.5px solid #e2e6ef', borderRadius: 4, fontSize: 11, cursor: page >= totalPages - 1 ? 'default' : 'pointer', background: '#fff', opacity: page >= totalPages - 1 ? 0.4 : 1 }}>»</button>
            </Box>
          </Box>
        )}
      </Box>

      {/* ══ DIALOG ═══════════════════════════════════════════════════════════ */}
      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="xl" fullWidth PaperProps={{ sx: { maxHeight: '95vh' } }}>
        <DialogTitle sx={{ fontSize: 15, fontWeight: 500, pb: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box>
            {editing ? 'Edit Trip' : 'Add New Trip'}
            {editing && <Typography component="span" sx={{ fontSize: 11, color: '#6b7a99', ml: 1.5 }}>Updating will refresh invoice & dashboard instantly</Typography>}
          </Box>
          {!editing && (
            <Box sx={{ display: 'flex', gap: 0.5 }}>
              <Button size="small" variant={activeTab === 'owned' ? 'contained' : 'outlined'} onClick={() => switchTab('owned')}
                sx={{ fontSize: 12, bgcolor: activeTab === 'owned' ? '#1a2744' : 'transparent', borderColor: '#2563eb', color: activeTab === 'owned' ? '#fff' : '#2563eb' }}>🚛 Owned</Button>
              {isAdmin && (
                <Button size="small" variant={activeTab === 'brokerage' ? 'contained' : 'outlined'} onClick={() => switchTab('brokerage')}
                  sx={{ fontSize: 12, bgcolor: activeTab === 'brokerage' ? '#f59e0b' : 'transparent', borderColor: '#f59e0b', color: activeTab === 'brokerage' ? '#fff' : '#92400e' }}>🤝 Brokerage</Button>
              )}
            </Box>
          )}
        </DialogTitle>

        <DialogContent dividers sx={{ pt: 2 }}>
          {activeTab === 'brokerage' && (
            <Alert severity="info" sx={{ mb: 2, fontSize: 12 }}>
              <b>Brokerage mode:</b> You collect full freight from consignee, deduct your commission ({form.commission_percent || 5}%), pay the rest to the owner. Invoice is generated for the consignee + owner ledger entry is created.
            </Alert>
          )}

          <Grid container spacing={2}>
            {/* ── LEFT ── */}
            <Grid item xs={12} md={showFreightInForm ? 8 : 12}>

              {/* Section 1: LR & Route */}
              <Box sx={{ bgcolor: '#fafbfc', border: '0.5px solid #e2e6ef', borderRadius: '6px', p: '12px', mb: 1.5 }}>
                <Typography sx={{ fontSize: 10, fontWeight: 600, color: '#6b7a99', textTransform: 'uppercase', letterSpacing: '0.06em', mb: 1.2 }}>LR & Route details</Typography>
                <Grid container spacing={1.5}>
                  <Grid item xs={4}>
                    <TextField label="LR Number *" fullWidth value={form.lr_number}
                      onChange={e => f('lr_number', e.target.value)} onBlur={() => blur('lr_number')}
                      error={touched.lr_number && !!errors.lr_number} helperText={touched.lr_number && errors.lr_number}
                      InputProps={{ endAdornment: lrLoading ? <CircularProgress size={14} /> : null }}
                      sx={{ '& .MuiOutlinedInput-root': { bgcolor: 'rgba(37,99,235,0.04)' } }} />
                  </Grid>
                  <Grid item xs={4}>
                    <TextField label="LR Date *" type="date" fullWidth
                      value={toDateStr(form.trip_date)}
                      onChange={e => f('trip_date', e.target.value)} onBlur={() => blur('trip_date')}
                      error={touched.trip_date && !!errors.trip_date} helperText={touched.trip_date && errors.trip_date}
                      InputLabelProps={{ shrink: true }} />
                  </Grid>
                  <Grid item xs={4}>
                    <TextField select label="Status" fullWidth value={form.status} onChange={e => f('status', e.target.value)}>
                      {[['planned', 'Planned'], ['in_progress', 'In Progress'], ['completed', 'Completed'], ['cancelled', 'Cancelled']].map(([v, l]) =>
                        <MenuItem key={v} value={v}>{l}</MenuItem>)}
                    </TextField>
                  </Grid>
                  <Grid item xs={5}>
                    <TextField label="From *" fullWidth value={form.from_location}
                      onChange={e => f('from_location', e.target.value)} onBlur={() => blur('from_location')}
                      error={touched.from_location && !!errors.from_location} helperText={touched.from_location && errors.from_location}
                      placeholder="e.g. Pune" />
                  </Grid>
                  <Grid item xs={5}>
                    <TextField label="To *" fullWidth value={form.to_location}
                      onChange={e => f('to_location', e.target.value)} onBlur={() => blur('to_location')}
                      error={touched.to_location && !!errors.to_location} helperText={touched.to_location && errors.to_location}
                      placeholder="e.g. Mumbai" />
                  </Grid>
                  <Grid item xs={2}>
                    <TextField label="KM" type="number" fullWidth value={form.distance_km} onChange={e => f('distance_km', e.target.value)} inputProps={{ min: 0 }} />
                  </Grid>
                  <Grid item xs={4}>
                    <TextField label="Weight (tons)" type="number" fullWidth value={form.weight_tons} onChange={e => f('weight_tons', e.target.value)} inputProps={{ min: 0 }} />
                  </Grid>
                  <Grid item xs={8}>
                    <TextField select label="Consignee" fullWidth value={form.consignee_id} onChange={e => f('consignee_id', e.target.value)}>
                      <MenuItem value=""><em>— Select consignee (optional) —</em></MenuItem>
                      {consignees.map(c => <MenuItem key={c.id} value={String(c.id)}>{c.name}{c.city ? ` — ${c.city}` : ''}</MenuItem>)}
                    </TextField>
                  </Grid>
                  <Grid item xs={12}>
                    <TextField label="Notes" fullWidth multiline rows={1} value={form.notes || ''} onChange={e => f('notes', e.target.value)} />
                  </Grid>
                </Grid>
              </Box>

              {/* Section 2a: Truck & Driver — owned */}
              {activeTab === 'owned' && (
                <Box sx={{ bgcolor: '#eff6ff', border: '0.5px solid #bfdbfe', borderRadius: '6px', p: '12px', mb: 1.5 }}>
                  <Typography sx={{ fontSize: 10, fontWeight: 600, color: '#1e40af', textTransform: 'uppercase', letterSpacing: '0.06em', mb: 1.2 }}>Vehicle & Driver</Typography>
                  <Grid container spacing={1.5}>
                    <Grid item xs={6}>
                      <TextField select label="Truck *" fullWidth value={form.truck_id}
                        onChange={e => f('truck_id', e.target.value)} onBlur={() => blur('truck_id')}
                        error={touched.truck_id && !!errors.truck_id} helperText={touched.truck_id && errors.truck_id}>
                        <MenuItem value=""><em>— Select truck —</em></MenuItem>
                        {trucks.map(t => <MenuItem key={t.id} value={String(t.id)}>{t.truck_number}{t.truck_type ? ` — ${t.truck_type}` : ''}</MenuItem>)}
                      </TextField>
                    </Grid>
                    <Grid item xs={6}>
                      <TextField select label="Driver *" fullWidth value={form.driver_id}
                        onChange={e => f('driver_id', e.target.value)} onBlur={() => blur('driver_id')}
                        error={touched.driver_id && !!errors.driver_id} helperText={touched.driver_id && errors.driver_id}>
                        <MenuItem value=""><em>— Select driver —</em></MenuItem>
                        {drivers.filter(d => d.is_active).map(d => <MenuItem key={d.id} value={String(d.id)}>{d.name}</MenuItem>)}
                      </TextField>
                    </Grid>
                  </Grid>
                </Box>
              )}

              {/* Section 2b: External owner — brokerage */}
              {activeTab === 'brokerage' && (
                <Box sx={{ bgcolor: '#fffbeb', border: '0.5px solid #fcd34d', borderRadius: '6px', p: '12px', mb: 1.5 }}>
                  <Typography sx={{ fontSize: 10, fontWeight: 600, color: '#92400e', textTransform: 'uppercase', letterSpacing: '0.06em', mb: 1.2 }}>External truck owner details</Typography>
                  <Grid container spacing={1.5}>
                    <Grid item xs={6}>
                      <TextField label="Owner name *" fullWidth value={form.broker_owner_name || ''}
                        onChange={e => f('broker_owner_name', e.target.value)} onBlur={() => blur('broker_owner_name')}
                        error={touched.broker_owner_name && !!errors.broker_owner_name} helperText={touched.broker_owner_name && errors.broker_owner_name} />
                    </Grid>
                    <Grid item xs={6}>
                      <TextField label="Owner phone *" fullWidth value={form.broker_owner_phone || ''}
                        onChange={e => f('broker_owner_phone', e.target.value.replace(/\D/, ''))}
                        onBlur={() => blur('broker_owner_phone')}
                        error={touched.broker_owner_phone && !!errors.broker_owner_phone}
                        helperText={touched.broker_owner_phone && errors.broker_owner_phone}
                        inputProps={{ maxLength: 10 }} />
                    </Grid>
                    <Grid item xs={6}>
                      <TextField label="Truck number *" fullWidth value={form.broker_truck_number || ''}
                        onChange={e => f('broker_truck_number', e.target.value)} onBlur={() => blur('broker_truck_number')}
                        error={touched.broker_truck_number && !!errors.broker_truck_number} helperText={touched.broker_truck_number && errors.broker_truck_number}
                        placeholder="e.g. MH04GH7788" />
                    </Grid>
                    <Grid item xs={6}>
                      <TextField label="Driver name" fullWidth value={form.broker_driver_name || ''} onChange={e => f('broker_driver_name', e.target.value)} />
                    </Grid>
                  </Grid>
                </Box>
              )}

              {/* Section 3: Freight & Billing */}
              {showFreightInForm && (
                <Box sx={{ bgcolor: '#fafbfc', border: '0.5px solid #e2e6ef', borderRadius: '6px', p: '12px', mb: 1.5 }}>
                  <Typography sx={{ fontSize: 10, fontWeight: 600, color: '#1e40af', textTransform: 'uppercase', letterSpacing: '0.06em', mb: 1.2 }}>Billing — freight and extra charges</Typography>
                  <Grid container spacing={1.5}>
                    <Grid item xs={4}>
                      <TextField label="Freight amount ₹ *" type="number" fullWidth value={form.freight_amount}
                        onChange={e => f('freight_amount', e.target.value)} onBlur={() => blur('freight_amount')}
                        error={touched.freight_amount && !!errors.freight_amount} helperText={touched.freight_amount && errors.freight_amount}
                        inputProps={{ min: 0 }} />
                    </Grid>
                    {activeTab === 'owned' && <>
                      <Grid item xs={2}><TextField label="Detention ₹" type="number" fullWidth value={form.detention_charges || ''} onChange={e => f('detention_charges', e.target.value)} inputProps={{ min: 0 }} /></Grid>
                      <Grid item xs={2}><TextField label="Kata ₹" type="number" fullWidth value={form.kata_charges || ''} onChange={e => f('kata_charges', e.target.value)} inputProps={{ min: 0 }} /></Grid>
                      <Grid item xs={2}><TextField label="Loading ₹" type="number" fullWidth value={form.loading_charges || ''} onChange={e => f('loading_charges', e.target.value)} inputProps={{ min: 0 }} /></Grid>
                      <Grid item xs={2}><TextField label="Unloading ₹" type="number" fullWidth value={form.unloading_charges || ''} onChange={e => f('unloading_charges', e.target.value)} inputProps={{ min: 0 }} /></Grid>
                    </>}
                    {activeTab === 'brokerage' && <>
                      <Grid item xs={4}>
                        <TextField label="Commission % *" type="number" fullWidth value={form.commission_percent}
                          onChange={e => f('commission_percent', e.target.value)} onBlur={() => blur('commission_percent')}
                          error={touched.commission_percent && !!errors.commission_percent}
                          helperText={touched.commission_percent && errors.commission_percent}
                          inputProps={{ min: 0, max: 100 }} />
                      </Grid>
                      <Grid item xs={4}>
                        <TextField label="Advance paid to owner ₹" type="number" fullWidth
                          value={form.broker_advance_paid || ''}
                          onChange={e => f('broker_advance_paid', e.target.value)} inputProps={{ min: 0 }} />
                      </Grid>
                      <Grid item xs={4}>
                        <TextField select label="Owner pay status" fullWidth value={form.broker_payment_status || 'pending'} onChange={e => f('broker_payment_status', e.target.value)}>
                          <MenuItem value="pending">Pending</MenuItem>
                          <MenuItem value="advance_paid">Advance paid</MenuItem>
                          <MenuItem value="settled">Fully settled</MenuItem>
                        </TextField>
                      </Grid>
                    </>}
                    <Grid item xs={4}>
                      <TextField select label="GST type" fullWidth value={form.gst_type} onChange={e => f('gst_type', e.target.value)}>
                        <MenuItem value="exempt">Exempt</MenuItem>
                        <MenuItem value="cgst_sgst">CGST + SGST (Intra-state)</MenuItem>
                        <MenuItem value="igst">IGST (Inter-state)</MenuItem>
                      </TextField>
                    </Grid>
                    <Grid item xs={4}>
                      <TextField label="GST %" type="number" fullWidth value={form.gst_rate || ''} onChange={e => f('gst_rate', e.target.value)} inputProps={{ min: 0, max: 28 }} />
                    </Grid>
                    {/* Total billable auto-row */}
                    <Grid item xs={12}>
                      {(() => {
                        const fr = num(form.freight_amount);
                        const det = num(form.detention_charges) + num(form.kata_charges) + num(form.loading_charges) + num(form.unloading_charges);
                        const gst = num(form.gst_rate) > 0 ? fr * num(form.gst_rate) / 100 : 0;
                        const total = fr + det + gst;
                        return (
                          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: '9px 12px', bgcolor: 'rgba(37,99,235,0.05)', border: '0.5px dashed #93c5fd', borderRadius: '6px' }}>
                            <Box>
                              <Typography sx={{ fontSize: 11, fontWeight: 600, color: '#1e40af' }}>Total billable</Typography>
                              <Typography sx={{ fontSize: 10, color: '#6b7a99' }}>Freight + extra charges + GST · auto-calculated</Typography>
                            </Box>
                            <Typography sx={{ fontSize: 16, fontWeight: 600, color: '#1a2744' }}>{fmt(total)}</Typography>
                          </Box>
                        );
                      })()}
                    </Grid>
                  </Grid>
                </Box>
              )}

              {/* Section 3b: Payment received */}
              {showFreightInForm && (
                <Box sx={{ bgcolor: 'rgba(240,253,244,0.5)', border: '0.5px solid #86efac', borderRadius: '6px', p: '12px', mb: 1.5 }}>
                  <Typography sx={{ fontSize: 10, fontWeight: 600, color: '#166534', textTransform: 'uppercase', letterSpacing: '0.06em', mb: 1.2 }}>Payment received from consignee</Typography>
                  <Grid container spacing={1.5}>
                    <Grid item xs={6}>
                      <TextField label="Initial advance ₹" type="number" fullWidth
                        value={form.advance_paid}
                        onChange={e => f('advance_paid', e.target.value)}
                        inputProps={{ min: 0 }}
                        helperText="Cash received before truck departed" />
                    </Grid>
                    <Grid item xs={6}>
                      <TextField label="Final settlement ₹" type="number" fullWidth
                        value={num(form.final_settlement) > 0 ? num(form.final_settlement) : ''}
                        disabled
                        placeholder="Not yet received"
                        helperText={num(form.final_settlement) > 0 ? 'Recorded via invoice payment' : 'Will be updated via Invoices page after delivery'}
                        sx={{ '& .MuiOutlinedInput-root': { bgcolor: 'rgba(22,163,74,0.04)' } }} />
                    </Grid>
                    {/* Discount given — read-only, only ever set from the Invoices page */}
                    {num(form.discount_amount) > 0 && (
                      <Grid item xs={12}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', p: '9px 12px', bgcolor: 'rgba(217,119,6,0.06)', border: '0.5px solid #fcd34d', borderRadius: '6px' }}>
                          <Box>
                            <Typography sx={{ fontSize: 12, color: '#92400e' }}>Discount given</Typography>
                            <Typography sx={{ fontSize: 11, color: '#6b7a99', mt: 0.3 }}>{form.discount_reason || 'Applied via invoice'} · applied via invoice</Typography>
                          </Box>
                          <Typography sx={{ fontSize: 16, fontWeight: 600, color: '#b45309' }}>{fmt(form.discount_amount)}</Typography>
                        </Box>
                      </Grid>
                    )}
                    {/* Total collected + Balance due auto row */}
                    <Grid item xs={6}>
                      {(() => {
                        const fr = num(form.freight_amount);
                        const det = num(form.detention_charges) + num(form.kata_charges) + num(form.loading_charges) + num(form.unloading_charges);
                        const gst = num(form.gst_rate) > 0 ? fr * num(form.gst_rate) / 100 : 0;
                        const total = fr + det + gst;
                        const adv = num(form.advance_paid);
                        const finalSettle = num(form.final_settlement) || 0;
                        const collected = adv + finalSettle;
                        return (
                          <Box sx={{ p: '9px 12px', bgcolor: 'rgba(22,163,74,0.06)', border: '0.5px solid #86efac', borderRadius: '6px' }}>
                            <Typography sx={{ fontSize: 10, color: '#6b7a99', mb: 0.3 }}>Total collected (auto)</Typography>
                            <Typography sx={{ fontSize: 15, fontWeight: 600, color: '#166534' }}>{fmt(collected)}</Typography>
                            <Typography sx={{ fontSize: 10, color: '#6b7a99', mt: 0.3 }}>Initial advance + final settlement</Typography>
                          </Box>
                        );
                      })()}
                    </Grid>
                    <Grid item xs={6}>
                      {(() => {
                        const fr = num(form.freight_amount);
                        const det = num(form.detention_charges) + num(form.kata_charges) + num(form.loading_charges) + num(form.unloading_charges);
                        const gst = num(form.gst_rate) > 0 ? fr * num(form.gst_rate) / 100 : 0;
                        const total = fr + det + gst;
                        const adv = num(form.advance_paid);
                        const finalSettle2 = num(form.final_settlement) || 0;
                        const disc = num(form.discount_amount) || 0;
                        const bal = editing && form.balance_due !== ''
                          ? num(form.balance_due)
                          : Math.max(0, total - adv - finalSettle2 - disc);
                        return (
                          <Box sx={{ p: '9px 12px', bgcolor: bal > 0 ? 'rgba(217,119,6,0.06)' : 'rgba(22,163,74,0.06)', border: `0.5px solid ${bal > 0 ? '#fcd34d' : '#86efac'}`, borderRadius: '6px' }}>
                            <Typography sx={{ fontSize: 10, color: '#6b7a99', mb: 0.3 }}>Balance due (auto)</Typography>
                            <Typography sx={{ fontSize: 15, fontWeight: 600, color: bal > 0 ? '#d97706' : '#166534' }}>{bal > 0 ? fmt(bal) : (disc > 0 ? '₹0 — Settled with discount' : '₹0 — Fully paid')}</Typography>
                            <Typography sx={{ fontSize: 10, color: '#6b7a99', mt: 0.3 }}>{disc > 0 ? 'Total billable − total collected − discount' : 'Total billable − total collected'}</Typography>
                          </Box>
                        );
                      })()}
                    </Grid>
                  </Grid>
                </Box>
              )}

              {/* Section 4: Trip expenses — owned only */}
              {activeTab === 'owned' && showFreightInForm && (
                <Box sx={{ bgcolor: '#fff8f0', border: '0.5px solid #fed7aa', borderRadius: '6px', p: '12px' }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                    <Typography sx={{ fontSize: 10, fontWeight: 600, color: '#9a3412', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                      Trip expenses — Diesel, Toll, RTO, Repair etc.
                    </Typography>
                    <Button size="small" startIcon={<Add />} onClick={addExp}
                      sx={{ fontSize: 11, color: '#9a3412', border: '0.5px solid #fed7aa', py: 0.3 }}>Add row</Button>
                  </Box>
                  {expenses.length === 0 && (
                    <Typography sx={{ fontSize: 12, color: '#c2410c', opacity: 0.7, py: 0.5 }}>
                      No expenses yet. Click "Add row" to log diesel, toll, repair costs etc.
                    </Typography>
                  )}
                  {expenses.map((exp, i) => (
                    <Grid container spacing={1} key={i} sx={{ mb: 1, alignItems: 'center' }}>
                      <Grid item xs={3}>
                        <TextField select size="small" fullWidth label="Type" value={exp.expense_type} onChange={e => updExp(i, 'expense_type', e.target.value)}>
                          {EXPENSE_TYPES.map(t => <MenuItem key={t.value} value={t.value}>{t.label}</MenuItem>)}
                        </TextField>
                      </Grid>
                      <Grid item xs={2}>
                        <TextField size="small" type="number" fullWidth label="Amount ₹" value={exp.amount} onChange={e => updExp(i, 'amount', e.target.value)} inputProps={{ min: 0 }} />
                      </Grid>
                      <Grid item xs={4}>
                        <TextField size="small" fullWidth label="Description" value={exp.description || ''} onChange={e => updExp(i, 'description', e.target.value)} placeholder="e.g. Diesel — Pune highway" />
                      </Grid>
                      <Grid item xs={2}>
                        <TextField size="small" type="date" fullWidth label="Date"
                          value={toDateStr(exp.expense_date) || toDateStr(form.trip_date)}
                          onChange={e => updExp(i, 'expense_date', e.target.value)}
                          InputLabelProps={{ shrink: true }} />
                      </Grid>
                      <Grid item xs={1} sx={{ textAlign: 'center' }}>
                        <IconButton size="small" onClick={() => delExp(i)} sx={{ color: '#dc2626' }}><Delete fontSize="small" /></IconButton>
                      </Grid>
                    </Grid>
                  ))}
                  {expenses.length > 0 && (
                    <Box sx={{ display: 'flex', justifyContent: 'flex-end', pt: 1, borderTop: '0.5px solid #fed7aa', mt: 0.5 }}>
                      <Typography sx={{ fontSize: 12, fontWeight: 500, color: '#9a3412' }}>Total: {fmt(totalExp)}</Typography>
                    </Box>
                  )}
                </Box>
              )}
            </Grid>

            {/* ── RIGHT — Calculator ── */}
            {showFreightInForm && (
              <Grid item xs={12} md={4}>
                <Box sx={{ bgcolor: '#1a2744', borderRadius: '8px', p: '14px', color: '#fff', position: 'sticky', top: 0 }}>
                  <Typography sx={{ fontSize: 11, fontWeight: 600, color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: '0.06em', mb: 1.5 }}>
                    {activeTab === 'owned' ? 'Live profit calculator' : 'Commission calculator'}
                  </Typography>

                  {activeTab === 'owned' && (() => {
                    const c = ownedCalc();
                    return <>
                      <Row label="Freight" value={fmt(c.fr)} />
                      {c.det > 0 && <Row label="+ Detention / Kata / Load" value={`+ ${fmt(c.det)}`} valueColor="#93c5fd" />}
                      {c.gst > 0 && <Row label={`+ GST (${form.gst_rate}%)`} value={`+ ${fmt(c.gst)}`} valueColor="#93c5fd" />}
                      <Box sx={{ my: 0.8, borderTop: '1px solid rgba(255,255,255,0.15)', display: 'flex', justifyContent: 'space-between', pt: 0.8, fontSize: 12 }}>
                        <span style={{ color: 'rgba(255,255,255,0.7)', fontWeight: 500 }}>Total billable</span>
                        <span style={{ fontWeight: 600 }}>{fmt(c.billable)}</span>
                      </Box>
                      <Row label="− Initial advance" value={`− ${fmt(num(form.advance_paid))}`} valueColor="#fca5a5" />
                      {num(form.final_settlement) > 0 && <Row label="− Final settlement" value={`− ${fmt(num(form.final_settlement))}`} valueColor="#fca5a5" />}
                      {c.discount > 0 && <Row label={`− Discount (${form.discount_reason || 'applied via invoice'})`} value={`− ${fmt(c.discount)}`} valueColor="#f2c265" />}
                      <Box sx={{ my: 0.8, borderTop: '1px solid rgba(255,255,255,0.15)' }} />
                      <Row label="Balance due from client" value={fmt(c.due)} valueColor={c.due > 0 ? '#fbbf24' : '#4ade80'} bold />
                      <Box sx={{ my: 0.8, borderTop: '1px solid rgba(255,255,255,0.1)' }} />
                      <Row label="− Diesel + Toll + Other" value={`− ${fmt(c.ext)}`} valueColor="#fca5a5" />
                      <Row label={`− Driver extra (${form.distance_km || 0} km × ₹${(form.distance_km && c.drv) ? (c.drv / num(form.distance_km)).toFixed(2) : driverPayRate}${editing ? ' — locked' : ''})`} value={`− ${fmt(c.drv)}`} valueColor="#fca5a5" />
                      <Row label="Net profit (your earnings)" value={fmt(c.net)} valueColor={c.net >= 0 ? '#4ade80' : '#f87171'} bold />
                      {!editing && num(form.freight_amount) > 0 && (
                        <Box sx={{ mt: 1.5, p: '8px', bgcolor: 'rgba(255,255,255,0.07)', borderRadius: '5px', fontSize: 11, color: 'rgba(255,255,255,0.6)' }}>
                          ✓ Invoice will auto-generate on save
                        </Box>
                      )}
                    </>;
                  })()}

                  {activeTab === 'brokerage' && (() => {
                    const c = brokerCalc();
                    return <>
                      <Row label="Freight collected from consignee" value={fmt(c.fr)} />
                      <Box sx={{ my: 1, borderTop: '1px solid rgba(255,255,255,0.1)' }} />
                      <Row label={`Your commission (${c.pct}%)`} value={fmt(c.comm)} valueColor="#4ade80" bold />
                      <Row label="Pay to truck owner" value={fmt(c.owed)} valueColor="#93c5fd" />
                      <Box sx={{ my: 1, p: '8px', bgcolor: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.25)', borderRadius: '5px', fontSize: 11, color: '#fbbf24' }}>
                        No diesel / toll / driver expense on your side
                      </Box>
                      <Box sx={{ my: 1, borderTop: '1px solid rgba(255,255,255,0.15)' }} />
                      <Row label="Advance received from consignee" value={fmt(num(form.advance_paid))} />
                      <Row label="Balance due from consignee" value={fmt(c.due)} valueColor={c.due > 0 ? '#fbbf24' : '#4ade80'} />
                      <Box sx={{ my: 1, borderTop: '1px solid rgba(255,255,255,0.1)' }} />
                      <Row label="Advance paid to owner" value={fmt(num(form.broker_advance_paid))} />
                      <Row label="Still owed to owner" value={fmt(Math.max(0, c.ownerRem))} valueColor={c.ownerRem > 0 ? '#f87171' : '#4ade80'} />
                      <Box sx={{ mt: 1.5, p: '8px', bgcolor: 'rgba(255,255,255,0.07)', borderRadius: '5px', fontSize: 11, color: 'rgba(255,255,255,0.6)' }}>
                        ✓ Invoice will be generated for consignee<br />
                        ✓ Owner ledger entry will be created
                      </Box>
                    </>;
                  })()}
                </Box>
              </Grid>
            )}
          </Grid>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
          <Button onClick={() => setOpen(false)} sx={{ color: '#6b7a99' }}>Cancel</Button>
          <Button variant="contained" onClick={save} disabled={saving}
            sx={{ bgcolor: '#1a2744', px: 3, fontSize: 13, minWidth: 140 }}>
            {saving ? <CircularProgress size={18} color="inherit" /> : editing ? 'Update trip' : 'Save trip'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
