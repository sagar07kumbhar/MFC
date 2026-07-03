import React, { useEffect, useState } from 'react';
import { Box, Typography, Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Tabs, Tab } from '@mui/material';
import api from '../utils/api';
import { useToast } from '../components/Toast';
import { displayDate } from '../utils/dateUtils';

const fmt = n => `₹${(+n || 0).toLocaleString('en-IN')}`;
const fmtL = n => { const v = +n || 0; return v >= 100000 ? `₹${(v / 100000).toFixed(1)}L` : v >= 1000 ? `₹${(v / 1000).toFixed(1)}K` : `₹${v}`; };

const STATUS_STYLE = {
  pending: { bg: '#fee2e2', color: '#991b1b', label: 'Pending' },
  advance_paid: { bg: '#fef9c3', color: '#854d0e', label: 'Partial' },
  settled: { bg: '#dcfce7', color: '#166534', label: 'Cleared' },
};

export default function OwnerLedger() {
  const [records, setRecords] = useState([]);
  const [ownedTrips, setOwnedTrips] = useState([]);
  const [tab, setTab] = useState(0);
  const [payOpen, setPayOpen] = useState(false);
  const [selRec, setSelRec] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [saving, setSaving] = useState(false);
  const showToast = useToast();

  const load = async () => {
    try {
      // Brokerage owner payments
      const r = await api.get('/owner-payments');
      setRecords(r.data || []);
    } catch { }
    try {
      // Own fleet trips
      const r = await api.get('/trips?trip_type=owned&limit=200');
      setOwnedTrips(r.data.data || []);
    } catch { }
  };

  useEffect(() => { load(); }, []);

  // Group brokerage records by owner
  const owners = (() => {
    const map = {};
    records.forEach(r => {
      if (!map[r.owner_name]) {
        map[r.owner_name] = { owner_name: r.owner_name, phone: r.owner_phone || '—', trips: [], total_freight: 0, total_commission: 0, total_paid: 0, total_balance: 0 };
      }
      map[r.owner_name].trips.push(r);
      map[r.owner_name].total_freight += +r.freight_amount || 0;
      map[r.owner_name].total_commission += +r.commission_amount || 0;
      map[r.owner_name].total_paid += +r.advance_paid || 0;
      map[r.owner_name].total_balance += +r.balance_due || 0;
    });
    return Object.values(map).sort((a, b) => b.total_balance - a.total_balance);
  })();

  // Group owned trips by truck
  const ownFleet = (() => {
    const map = {};
    ownedTrips.forEach(t => {
      const key = t.truck_number || t.truck_id;
      if (!map[key]) map[key] = { truck: key, trips: [], total_freight: 0, total_advance: 0, total_balance: 0 };
      map[key].trips.push(t);
      map[key].total_freight += +t.freight_amount || 0;
      map[key].total_advance += +t.advance_paid || 0;
      map[key].total_balance += +t.balance_due || 0;
    });
    return Object.values(map).sort((a, b) => b.total_freight - a.total_freight);
  })();

  const openPay = (owner) => {
    if (owner.total_balance <= 0) { showToast('No pending balance for this owner', 'info'); return; }
    // Find the record with highest balance_due, fallback to any record for this owner
    const recs = records.filter(r => r.owner_name === owner.owner_name);
    const unsettled = recs.find(r => +r.balance_due > 0) || recs[0];
    if (!unsettled) { showToast('No records found for this owner', 'info'); return; }
    // Use a synthetic record with correct totals from the grouped data
    setSelRec({
      ...unsettled,
      payable_amount: owner.total_freight - owner.total_commission,
      advance_paid: owner.total_paid,
      balance_due: owner.total_balance,
    });
    setPayAmount(String(Math.round(owner.total_balance)));
    setPayOpen(true);
  };

  const confirmPay = async () => {
    if (!payAmount || +payAmount <= 0) { showToast('Enter valid amount', 'error'); return; }
    setSaving(true);
    try {
      await api.put(`/owner-payments/${selRec.id}/pay`, { amount: +payAmount });
      setPayOpen(false);
      await load();
      showToast(`Payment of ${fmt(+payAmount)} recorded for ${selRec.owner_name}`, 'success');
    } catch (e) { showToast(e.response?.data?.error || 'Failed', 'error'); }
    finally { setSaving(false); }
  };

  const totalPending = owners.reduce((s, o) => s + o.total_balance, 0);
  const totalPaid = owners.reduce((s, o) => s + o.total_paid, 0);
  const ownRevenue = ownFleet.reduce((s, t) => s + t.total_freight, 0);
  const ownBalance = ownFleet.reduce((s, t) => s + t.total_balance, 0);

  return (
    <Box>
      {/* Summary cards */}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '10px', mb: 2 }}>
        <Box sx={{ bgcolor: '#fff', borderRadius: '8px', border: '0.5px solid #e2e6ef', borderLeft: '3px solid #f59e0b', p: '12px 14px' }}>
          <Typography sx={{ fontSize: 11, color: '#6b7a99', mb: 0.3 }}>Brokerage owners</Typography>
          <Typography sx={{ fontSize: 20, fontWeight: 500 }}>{owners.length}</Typography>
        </Box>
        <Box sx={{ bgcolor: '#fff', borderRadius: '8px', border: '0.5px solid #e2e6ef', borderLeft: '3px solid #dc2626', p: '12px 14px' }}>
          <Typography sx={{ fontSize: 11, color: '#6b7a99', mb: 0.3 }}>Pending to owners</Typography>
          <Typography sx={{ fontSize: 20, fontWeight: 500, color: '#dc2626' }}>{fmtL(totalPending)}</Typography>
        </Box>
        <Box sx={{ bgcolor: '#fff', borderRadius: '8px', border: '0.5px solid #e2e6ef', borderLeft: '3px solid #2563eb', p: '12px 14px' }}>
          <Typography sx={{ fontSize: 11, color: '#6b7a99', mb: 0.3 }}>Own fleet revenue</Typography>
          <Typography sx={{ fontSize: 20, fontWeight: 500, color: '#2563eb' }}>{fmtL(ownRevenue)}</Typography>
        </Box>
        <Box sx={{ bgcolor: '#fff', borderRadius: '8px', border: '0.5px solid #e2e6ef', borderLeft: '3px solid #d97706', p: '12px 14px' }}>
          <Typography sx={{ fontSize: 11, color: '#6b7a99', mb: 0.3 }}>Own fleet balance due</Typography>
          <Typography sx={{ fontSize: 20, fontWeight: 500, color: '#d97706' }}>{fmtL(ownBalance)}</Typography>
          <Typography sx={{ fontSize: 11, color: '#6b7a99' }}>To collect from consignees</Typography>
        </Box>
      </Box>

      <Box sx={{ bgcolor: '#fff', borderRadius: '8px', border: '0.5px solid #e2e6ef', overflow: 'hidden' }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)}
          sx={{ borderBottom: '0.5px solid #e2e6ef', px: 1, '& .MuiTab-root': { fontSize: 12, minHeight: 42, textTransform: 'none', color: '#6b7a99' }, '& .Mui-selected': { color: '#1a2744', fontWeight: 500 }, '& .MuiTabs-indicator': { bgcolor: '#1a2744' } }}>
          <Tab label={`Brokerage owners (${owners.length})`} />
          <Tab label={`Own fleet trips (${ownedTrips.length})`} />
        </Tabs>

        {/* TAB 1 — Brokerage owners */}
        {tab === 0 && (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#fafbfc' }}>
                {['Owner', 'Phone', 'Trips', 'Total freight', 'Commission', 'Paid', 'Pending', 'Status', 'Action'].map(h => (
                  <th key={h} style={{ padding: '8px 12px', textAlign: 'left', fontSize: 11, fontWeight: 500, color: '#6b7a99', borderBottom: '0.5px solid #e2e6ef', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {owners.map(o => {
                const st = o.total_balance <= 0 ? STATUS_STYLE.settled : o.total_paid > 0 && o.total_paid < (o.total_freight - o.total_commission) ? STATUS_STYLE.advance_paid : STATUS_STYLE.pending;
                return (
                  <tr key={o.owner_name}
                    onMouseEnter={e => e.currentTarget.style.background = '#f8f9fc'}
                    onMouseLeave={e => e.currentTarget.style.background = '#fff'}
                    style={{ borderBottom: '0.5px solid #e2e6ef' }}>
                    <td style={{ padding: '9px 12px', fontWeight: 500, fontSize: 13 }}>{o.owner_name}</td>
                    <td style={{ padding: '9px 12px', fontSize: 12, color: '#6b7a99' }}>{o.phone}</td>
                    <td style={{ padding: '9px 12px', fontSize: 12 }}>{o.trips.length}</td>
                    <td style={{ padding: '9px 12px', fontSize: 12 }}>{fmt(o.total_freight)}</td>
                    <td style={{ padding: '9px 12px', fontSize: 12, color: '#92400e' }}>{fmt(o.total_commission)}</td>
                    <td style={{ padding: '9px 12px', fontSize: 12, color: '#16a34a' }}>{fmt(o.total_paid)}</td>
                    <td style={{ padding: '9px 12px', fontSize: 12, fontWeight: o.total_balance > 0 ? 500 : 400, color: o.total_balance > 0 ? '#d97706' : '#6b7a99' }}>
                      {o.total_balance > 0 ? fmt(o.total_balance) : '—'}
                    </td>
                    <td style={{ padding: '9px 12px' }}>
                      <span style={{ display: 'inline-block', padding: '2px 8px', borderRadius: 20, fontSize: 11, fontWeight: 500, background: st.bg, color: st.color }}>{st.label}</span>
                    </td>
                    <td style={{ padding: '9px 12px' }}>
                      {o.total_balance > 0 ? (
                        <button onClick={() => openPay(o)} style={{ padding: '3px 10px', background: '#1a2744', color: '#fff', border: 'none', borderRadius: 4, fontSize: 10, cursor: 'pointer' }}>Pay now</button>
                      ) : (
                        <button style={{ padding: '3px 10px', background: '#fff', color: '#6b7a99', border: '0.5px solid #e2e6ef', borderRadius: 4, fontSize: 10, cursor: 'pointer' }}>View</button>
                      )}
                    </td>
                  </tr>
                );
              })}
              {!owners.length && <tr><td colSpan={9} style={{ padding: '32px', textAlign: 'center', color: '#6b7a99', fontSize: 12 }}>No brokerage owner records yet.</td></tr>}
            </tbody>
          </table>
        )}

        {/* TAB 2 — Own fleet trips */}
        {tab === 1 && (
          <Box>
            {/* Per truck summary */}
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))', gap: '10px', p: '14px', borderBottom: '0.5px solid #e2e6ef' }}>
              {ownFleet.map(t => (
                <Box key={t.truck} sx={{ bgcolor: '#fafbfc', borderRadius: '6px', border: '0.5px solid #e2e6ef', p: '10px 12px' }}>
                  <Typography sx={{ fontSize: 13, fontWeight: 600, mb: 0.5 }}>{t.truck}</Typography>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, mb: 0.3 }}>
                    <span style={{ color: '#6b7a99' }}>Trips</span><span>{t.trips.length}</span>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, mb: 0.3 }}>
                    <span style={{ color: '#6b7a99' }}>Total freight</span><span style={{ fontWeight: 500 }}>{fmt(t.total_freight)}</span>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                    <span style={{ color: '#6b7a99' }}>Balance to collect</span>
                    <span style={{ color: t.total_balance > 0 ? '#d97706' : '#16a34a', fontWeight: 500 }}>
                      {t.total_balance > 0 ? fmt(t.total_balance) : 'All collected ✓'}
                    </span>
                  </Box>
                </Box>
              ))}
              {!ownFleet.length && <Typography sx={{ fontSize: 12, color: '#6b7a99', p: 1 }}>No owned trips yet.</Typography>}
            </Box>

            {/* Trip level detail */}
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ background: '#fafbfc' }}>
                  {['LR No.', 'Date', 'Route', 'Truck', 'Driver', 'Freight', 'Advance', 'Balance due', 'Status'].map(h => (
                    <th key={h} style={{ padding: '7px 12px', textAlign: 'left', fontSize: 11, fontWeight: 500, color: '#6b7a99', borderBottom: '0.5px solid #e2e6ef', whiteSpace: 'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ownedTrips.map(t => (
                  <tr key={t.id}
                    onMouseEnter={e => e.currentTarget.style.background = '#f8f9fc'}
                    onMouseLeave={e => e.currentTarget.style.background = '#fff'}
                    style={{ borderBottom: '0.5px solid #e2e6ef' }}>
                    <td style={{ padding: '8px 12px', fontSize: 12, fontWeight: 500 }}>{t.lr_number}</td>
                    <td style={{ padding: '8px 12px', fontSize: 12, color: '#6b7a99' }}>{displayDate(t.trip_date, { day: '2-digit', month: 'short' })}</td>
                    <td style={{ padding: '8px 12px', fontSize: 12 }}>{t.from_location}→{t.to_location}</td>
                    <td style={{ padding: '8px 12px', fontSize: 12 }}>{t.truck_number || '—'}</td>
                    <td style={{ padding: '8px 12px', fontSize: 12 }}>{t.driver_name || '—'}</td>
                    <td style={{ padding: '8px 12px', fontSize: 12 }}>{fmt(t.freight_amount)}</td>
                    <td style={{ padding: '8px 12px', fontSize: 12 }}>{fmt(t.advance_paid)}</td>
                    <td style={{ padding: '8px 12px', fontSize: 12, fontWeight: +t.balance_due > 0 ? 500 : 400, color: +t.balance_due > 0 ? '#d97706' : '#16a34a' }}>
                      {+t.balance_due > 0 ? fmt(t.balance_due) : '—'}
                    </td>
                    <td style={{ padding: '8px 12px' }}>
                      <span style={{
                        display: 'inline-block', padding: '2px 8px', borderRadius: 20, fontSize: 11, fontWeight: 500,
                        background: { planned: '#f1f5f9', in_progress: '#dbeafe', completed: '#dcfce7', cancelled: '#fee2e2' }[t.status] || '#f1f5f9',
                        color: { planned: '#475569', in_progress: '#1e40af', completed: '#166534', cancelled: '#991b1b' }[t.status] || '#475569'
                      }}>
                        {t.status?.replace('_', ' ')}
                      </span>
                    </td>
                  </tr>
                ))}
                {!ownedTrips.length && <tr><td colSpan={9} style={{ padding: '24px', textAlign: 'center', color: '#6b7a99', fontSize: 12 }}>No owned trips yet.</td></tr>}
              </tbody>
            </table>
          </Box>
        )}
      </Box>

      {/* Pay dialog */}
      <Dialog open={payOpen} onClose={() => setPayOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontSize: 15, fontWeight: 500 }}>Record payment to owner</DialogTitle>
        <DialogContent sx={{ pt: 1 }}>
          {selRec && (
            <Box>
              <Box sx={{ bgcolor: '#f8fafc', borderRadius: '6px', p: '12px', mb: 2 }}>
                <Typography sx={{ fontSize: 13, fontWeight: 500, mb: 0.3 }}>{selRec.owner_name}</Typography>
                <Typography sx={{ fontSize: 12, color: '#6b7a99', mb: 1 }}>{selRec.owner_phone}</Typography>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, mb: 0.5 }}>
                  <span style={{ color: '#6b7a99' }}>Total payable</span><span style={{ fontWeight: 500 }}>{fmt(selRec.payable_amount)}</span>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, mb: 0.5 }}>
                  <span style={{ color: '#6b7a99' }}>Already paid</span><span style={{ color: '#16a34a', fontWeight: 500 }}>{fmt(selRec.advance_paid)}</span>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, borderTop: '0.5px solid #e2e6ef', pt: 0.8, mt: 0.8 }}>
                  <span style={{ color: '#6b7a99' }}>Still pending</span><span style={{ color: '#d97706', fontWeight: 600 }}>{fmt(selRec.balance_due)}</span>
                </Box>
              </Box>
              <TextField label="Payment amount ₹" type="number" fullWidth value={payAmount}
                onChange={e => setPayAmount(e.target.value)} autoFocus
                helperText="Amount you are paying to the owner now"
                inputProps={{ min: 1, max: selRec.balance_due }} />
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button onClick={() => setPayOpen(false)} sx={{ color: '#6b7a99' }}>Cancel</Button>
          <Button variant="contained" onClick={confirmPay} disabled={saving}
            sx={{ bgcolor: '#16a34a', minWidth: 140 }}>
            {saving ? 'Saving...' : 'Confirm payment'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
