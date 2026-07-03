import React, { useEffect, useState } from 'react';
import {
  Box, Typography, Button, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, Chip, Tabs, Tab, CircularProgress, MenuItem
} from '@mui/material';
import { Print, Visibility } from '@mui/icons-material';
import api from '../utils/api';
import { useToast } from '../components/Toast';
import { displayDate } from '../utils/dateUtils';

const fmt = n => `₹${(+n || 0).toLocaleString('en-IN')}`;
const PAY_COLOR = { unpaid: 'error', partial: 'warning', paid: 'success' };

function toWords(n) {
  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
    'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  n = Math.round(+n || 0);
  if (n === 0) return 'Zero';
  if (n < 20) return a[n];
  if (n < 100) return b[Math.floor(n / 10)] + (n % 10 ? ' ' + a[n % 10] : '');
  if (n < 1000) return a[Math.floor(n / 100)] + ' Hundred' + (n % 100 ? ' ' + toWords(n % 100) : '');
  if (n < 100000) return toWords(Math.floor(n / 1000)) + ' Thousand' + (n % 1000 ? ' ' + toWords(n % 1000) : '');
  if (n < 10000000) return toWords(Math.floor(n / 100000)) + ' Lakh' + (n % 100000 ? ' ' + toWords(n % 100000) : '');
  return toWords(Math.floor(n / 10000000)) + ' Crore' + (n % 10000000 ? ' ' + toWords(n % 10000000) : '');
}

// Build invoice HTML — used for BOTH view (iframe) and print (new window)
function buildInvoiceHTML(inv, forPrint = false) {
  if (!inv) return '';
  const trips = inv.trips || [];
  const bal = Math.max(0, (+inv.total_amount || 0) - (+inv.amount_paid || 0) - (+inv.discount_amount || 0));
  const words = toWords(Math.round(+inv.total_amount || 0));
  const badgeBg = inv.payment_status === 'paid' ? '#dcfce7' : inv.payment_status === 'partial' ? '#fef9c3' : '#fee2e2';
  const badgeColor = inv.payment_status === 'paid' ? '#166534' : inv.payment_status === 'partial' ? '#854d0e' : '#991b1b';

  const tripRows = trips.length > 0
    ? trips.map((t, i) => `
        <tr>
          <td>${i + 1}</td>
          <td><strong>${t.lr_number || '—'}</strong></td>
          <td>${t.trip_date ? t.trip_date.slice(0, 10) : '—'}</td>
          <td>${(t.from_location || '—')} → ${(t.to_location || '—')}</td>
          <td>${t.truck_number || t.broker_truck_number || '—'}</td>
          <td style="text-align:center">${t.weight_tons || '—'}</td>
          <td style="text-align:right"><strong>${fmt(t.freight_amount)}</strong></td>
        </tr>`).join('')
    : `<tr><td colspan="7" style="text-align:center;color:#888;padding:14px">${inv.notes || inv.invoice_number}</td></tr>`;

  const gstRows = +inv.gst_amount > 0 ? `
    <tr><td style="color:#888">CGST (9%)</td><td style="text-align:right">${fmt(+inv.gst_amount / 2)}</td></tr>
    <tr><td style="color:#888">SGST (9%)</td><td style="text-align:right">${fmt(+inv.gst_amount / 2)}</td></tr>` : '';

  const printBtn = forPrint ? '' : `
    <div style="text-align:right;margin-bottom:20px">
      <button onclick="window.print()" style="padding:8px 20px;background:#1a2744;color:#fff;border:none;border-radius:6px;cursor:pointer;font-size:13px;margin-right:8px">🖨 Print</button>
      <button onclick="window.close()" style="padding:8px 16px;background:#fff;color:#374151;border:1px solid #d1d5db;border-radius:6px;cursor:pointer;font-size:13px">Close</button>
    </div>`;

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8"/>
<title>Invoice ${inv.invoice_number}</title>
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: Arial, Helvetica, sans-serif; font-size: 12px; color: #111; background: #fff; padding: 30px; max-width: 800px; margin: 0 auto; }
  table { width: 100%; border-collapse: collapse; }
  th { background: #1a2744; color: #fff; padding: 8px 10px; text-align: left; font-weight: 500; font-size: 11px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  td { padding: 7px 10px; border-bottom: 1px solid #e5e7eb; font-size: 11.5px; }
  .hdr { display: flex; justify-content: space-between; align-items: flex-start; padding-bottom: 14px; border-bottom: 2.5px solid #1a2744; margin-bottom: 16px; }
  .logo-circle { width: 54px; height: 54px; background: #1a2744; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #fff; font-weight: 700; font-size: 14px; flex-shrink: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .co { display: flex; align-items: center; gap: 14px; }
  .co-name { font-size: 17px; font-weight: 700; color: #1a2744; margin-bottom: 3px; }
  .sub { font-size: 10.5px; color: #6b7280; margin-top: 2px; }
  .inv-no { font-size: 17px; font-weight: 700; color: #1a2744; }
  .g2 { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 16px; }
  .lbl { font-size: 10px; color: #9ca3af; text-transform: uppercase; letter-spacing: 0.06em; margin-bottom: 5px; }
  .divider { border: none; border-top: 1px solid #e5e7eb; margin: 14px 0; }
  .totals-wrap { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-top: 14px; }
  .totals-table td { padding: 5px 10px; border-bottom: 1px solid #f3f4f6; }
  .tot-bold { font-weight: 700; font-size: 13px; background: #f9fafb; }
  .ftr { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 28px; padding-top: 14px; border-top: 1px solid #e5e7eb; }
  .sign-line { border-top: 1px solid #374151; padding-top: 5px; min-width: 200px; font-size: 11px; font-weight: 600; margin-top: 44px; text-align: center; }
  @media print {
    body { padding: 20px; }
    button { display: none !important; }
  }
</style>
</head>
<body>
${printBtn}

<!-- HEADER -->
<div class="hdr">
  <div class="co">
    <div class="logo-circle">MFC</div>
    <div>
      <div class="co-name">${inv.business_name || 'Mumbai Freight Carriers'}</div>
      <div class="sub">Nigdi, Pune — Subject to Pune Jurisdiction</div>
      <div class="sub">GSTIN: ${inv.company_gstin || '27DAPPS1266E1ZF'} &nbsp;|&nbsp; PAN: ${inv.pan || 'DAPPS1266E'}</div>
      <div class="sub">Phone: ${inv.company_phone || '9999999999'}</div>
    </div>
  </div>
  <div style="text-align:right">
    <div style="font-size:11px;color:#9ca3af;text-transform:uppercase;letter-spacing:0.05em">Tax Invoice</div>
    <div class="inv-no" style="margin:4px 0">${inv.invoice_number}</div>
    <div class="sub">Date: ${inv.invoice_date ? inv.invoice_date.slice(0, 10) : '—'}</div>
    <div style="margin-top:6px;display:inline-block;padding:3px 10px;border-radius:20px;font-size:11px;font-weight:600;background:${badgeBg};color:${badgeColor};-webkit-print-color-adjust:exact;print-color-adjust:exact">
      ${(inv.payment_status || 'UNPAID').toUpperCase()}
    </div>
  </div>
</div>

<!-- BILL TO + BANK -->
<div class="g2">
  <div>
    <div class="lbl">Bill to</div>
    <div style="font-weight:600;font-size:13px">M/s. ${inv.consignee_name || '—'}</div>
    ${inv.consignee_address ? `<div class="sub" style="margin-top:3px">${inv.consignee_address}${inv.consignee_city ? ', ' + inv.consignee_city : ''}</div>` : ''}
    ${inv.consignee_gstin ? `<div class="sub">GSTIN: ${inv.consignee_gstin}</div>` : ''}
  </div>
  <div style="text-align:right">
    <div class="lbl">Bank details</div>
    <div style="font-weight:600">${inv.bank_name || 'ICICI Bank'}, Nigdi Branch</div>
    <div class="sub">A/c No: ${inv.bank_account || '000000000000'}</div>
    <div class="sub">IFSC: ${inv.bank_ifsc || 'ICIC0002305'}</div>
  </div>
</div>

<!-- TRIPS TABLE -->
<table style="margin-bottom:14px">
  <thead>
    <tr>
      <th style="width:30px">#</th>
      <th>LR No.</th>
      <th>Date</th>
      <th>Route</th>
      <th>Vehicle</th>
      <th style="text-align:center">Wt.(T)</th>
      <th style="text-align:right">Freight ₹</th>
    </tr>
  </thead>
  <tbody>${tripRows}</tbody>
</table>

<!-- TOTALS + WORDS -->
<div class="totals-wrap">
  <div>
    <div style="font-size:11px;font-style:italic;color:#374151;line-height:1.6">
      <strong>Amount in words:</strong><br/>${words} Rupees Only
    </div>
    <div class="sub" style="margin-top:8px">E&amp;OE. Subject to Pune Jurisdiction.</div>
    <div class="sub">PAN: ${inv.pan || 'DAPPS1266E'}</div>
  </div>
  <div>
    <table class="totals-table">
      <tr><td style="color:#6b7280">Freight</td><td style="text-align:right">${trips.length > 0 ? fmt(trips.reduce((s, t) => s + (+t.freight_amount || 0), 0)) : fmt(inv.subtotal)}</td></tr>
      ${trips.length > 0 && trips.some(t => +t.detention_charges > 0) ? `<tr><td style="color:#6b7280">Detention charges</td><td style="text-align:right">${fmt(trips.reduce((s, t) => s + (+t.detention_charges || 0), 0))}</td></tr>` : ''}
      ${trips.length > 0 && trips.some(t => +t.kata_charges > 0) ? `<tr><td style="color:#6b7280">Kata charges</td><td style="text-align:right">${fmt(trips.reduce((s, t) => s + (+t.kata_charges || 0), 0))}</td></tr>` : ''}
      ${trips.length > 0 && trips.some(t => +t.loading_charges > 0) ? `<tr><td style="color:#6b7280">Loading charges</td><td style="text-align:right">${fmt(trips.reduce((s, t) => s + (+t.loading_charges || 0), 0))}</td></tr>` : ''}
      ${trips.length > 0 && trips.some(t => +t.unloading_charges > 0) ? `<tr><td style="color:#6b7280">Unloading charges</td><td style="text-align:right">${fmt(trips.reduce((s, t) => s + (+t.unloading_charges || 0), 0))}</td></tr>` : ''}
      ${gstRows}
      <tr style="border-top:2px solid #1a2744;background:#f9fafb"><td style="font-weight:700">Total amount</td><td style="text-align:right;font-weight:700;font-size:13px;color:#1a2744">${fmt(inv.total_amount)}</td></tr>
      <tr style="color:#16a34a"><td>Advance received</td><td style="text-align:right">${fmt(inv.amount_paid)}</td></tr>
      ${+inv.discount_amount > 0 ? `<tr style="color:#b45309"><td>Discount (${inv.discount_reason || 'waived'})</td><td style="text-align:right">${fmt(inv.discount_amount)}</td></tr>` : ''}
      <tr style="font-weight:700;font-size:13px;color:${bal > 0 ? '#d97706' : '#16a34a'}">
        <td>Balance due</td>
        <td style="text-align:right">${fmt(bal)}</td>
      </tr>
    </table>
  </div>
</div>

<!-- FOOTER -->
<div class="ftr">
  <div>
    <div class="sub">This is a computer generated invoice</div>
    <div class="sub">Generated: ${new Date().toLocaleDateString('en-IN')}</div>
  </div>
  <div>
    <div class="sub" style="text-align:center;margin-bottom:0">For ${inv.business_name || 'Mumbai Freight Carriers'}, Pune</div>
    <div class="sign-line">Authorised Signatory</div>
  </div>
</div>

</body>
</html>`;
}

// Opens invoice in new window — works for both view and print
function openInvoiceWindow(inv) {
  const html = buildInvoiceHTML(inv, false);
  const win = window.open('', '_blank', 'width=860,height=980,scrollbars=yes,resizable=yes');
  if (!win) { alert('Please allow popups to view/print invoices'); return; }
  win.document.open();
  win.document.write(html);
  win.document.close();
}

// ── Main Invoices page ───────────────────────────────────────────────────────
export default function Invoices() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [payInv, setPayInv] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState(null); // null | 'recover' | 'discount'
  const [discountReason, setDiscountReason] = useState('');
  const [otherReason, setOtherReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState(0);
  const showToast = useToast();

  const load = async () => {
    try { const r = await api.get('/invoices'); setList(r.data || []); }
    catch { showToast('Failed to load invoices. Try again.', 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const handleView = async (inv) => {
    try {
      const r = await api.get(`/invoices/${inv.id}`);
      openInvoiceWindow(r.data);
    } catch { showToast('Failed to load invoice details', 'error'); }
  };

  const openPay = (inv) => {
    setPayInv(inv);
    setPayMode(null); setDiscountReason(''); setOtherReason('');
    const bal = Math.max(0, (+inv.total_amount || 0) - (+inv.amount_paid || 0) - (+inv.discount_amount || 0));
    setPayAmount(String(bal));
  };

  const confirmPay = async () => {
    if (!payAmount || +payAmount <= 0) { showToast('Enter valid amount', 'error'); return; }

    const total = +payInv.total_amount || 0;
    const newPaid = Math.min(+payInv.amount_paid + +payAmount, total);
    const shortfall = Math.max(0, total - newPaid - (+payInv.discount_amount || 0));

    let discountAmount = +payInv.discount_amount || 0;
    let discountReasonToSend = payInv.discount_reason || null;

    // Only ask for a decision if there's a genuine new shortfall and no discount
    // has already been locked in on this invoice before
    if (shortfall > 0 && !(+payInv.discount_amount > 0)) {
      if (!payMode) { showToast('Choose what to do with the remaining balance', 'error'); return; }
      if (payMode === 'discount') {
        if (!discountReason) { showToast('Select a reason for the discount', 'error'); return; }
        if (discountReason === 'Other' && !otherReason.trim()) { showToast('Enter the discount reason', 'error'); return; }
        discountAmount = shortfall;
        discountReasonToSend = discountReason === 'Other' ? otherReason.trim() : discountReason;
      }
    }

    const settled = newPaid + discountAmount;
    const newStatus = settled >= total ? 'paid' : settled > 0 ? 'partial' : 'unpaid';

    setSaving(true);
    try {
      await api.put(`/invoices/${payInv.id}/payment`, {
        amount_paid: newPaid,
        payment_status: newStatus,
        discount_amount: discountAmount,
        discount_reason: discountReasonToSend,
      });
      setPayInv(null); setPayAmount(''); setPayMode(null); setDiscountReason(''); setOtherReason('');
      await load();
      showToast(
        discountAmount > 0 && payMode === 'discount'
          ? `Payment recorded with ${fmt(discountAmount)} discount — invoice closed`
          : `Payment recorded! Invoice ${newStatus === 'paid' ? 'fully paid ✅' : 'partially paid'}`,
        'success'
      );
    } catch { showToast('Failed to record payment. Try again.', 'error'); }
    finally { setSaving(false); }
  };

  const TABS = [
    { label: 'All', filter: () => true },
    { label: 'Unpaid', filter: i => i.payment_status === 'unpaid' },
    { label: 'Partial', filter: i => i.payment_status === 'partial' },
    { label: 'Paid', filter: i => i.payment_status === 'paid' },
  ];
  const filtered = list.filter(TABS[tab].filter);
  const totalDue = list.reduce((s, i) => s + Math.max(0, (+i.total_amount || 0) - (+i.amount_paid || 0) - (+i.discount_amount || 0)), 0);

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', mt: 8 }}><CircularProgress /></Box>;

  return (
    <Box>
      {/* Summary cards */}
      <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '10px', mb: 2 }}>
        {[
          ['Total invoices', list.length, '#2563eb'],
          ['Unpaid', list.filter(i => i.payment_status === 'unpaid').length, '#dc2626'],
          ['Partial', list.filter(i => i.payment_status === 'partial').length, '#f59e0b'],
          ['To collect', fmt(totalDue), '#d97706'],
        ].map(([l, v, c]) => (
          <Box key={l} sx={{ bgcolor: '#fff', borderRadius: '8px', border: '0.5px solid #e2e6ef', borderLeft: `3px solid ${c}`, p: '12px 14px' }}>
            <Typography sx={{ fontSize: 11, color: '#6b7a99', mb: 0.3 }}>{l}</Typography>
            <Typography sx={{ fontSize: 20, fontWeight: 500 }}>{v}</Typography>
          </Box>
        ))}
      </Box>

      <Box sx={{ bgcolor: '#fff', borderRadius: '8px', border: '0.5px solid #e2e6ef', overflow: 'hidden' }}>
        {/* Tabs */}
        <Box sx={{ borderBottom: '0.5px solid #e2e6ef', px: 1 }}>
          <Tabs value={tab} onChange={(_, v) => setTab(v)}
            sx={{ '& .MuiTab-root': { fontSize: 12, minHeight: 40, textTransform: 'none', color: '#6b7a99' }, '& .Mui-selected': { color: '#1a2744', fontWeight: 500 }, '& .MuiTabs-indicator': { bgcolor: '#1a2744' } }}>
            {TABS.map((t, i) => (
              <Tab key={t.label} label={`${t.label} (${list.filter(t.filter).length})`} />
            ))}
          </Tabs>
        </Box>

        {/* Table */}
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#fafbfc' }}>
              {['Invoice no.', 'Date', 'Consignee', 'Total', 'Received', 'Balance due', 'Status', 'Actions'].map(h => (
                <th key={h} style={{ padding: '8px 12px', textAlign: 'left', fontSize: 11, fontWeight: 500, color: '#6b7a99', borderBottom: '0.5px solid #e2e6ef', whiteSpace: 'nowrap' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map(inv => {
              const bal = Math.max(0, (+inv.total_amount || 0) - (+inv.amount_paid || 0) - (+inv.discount_amount || 0));
              return (
                <tr key={inv.id}
                  onMouseEnter={e => e.currentTarget.style.background = '#f8f9fc'}
                  onMouseLeave={e => e.currentTarget.style.background = '#fff'}
                  style={{ borderBottom: '0.5px solid #e2e6ef' }}>
                  <td style={{ padding: '9px 12px', fontWeight: 500, fontSize: 12 }}>{inv.invoice_number}</td>
                  <td style={{ padding: '9px 12px', fontSize: 12, color: '#6b7a99' }}>
                    {displayDate(inv.invoice_date, { day: '2-digit', month: 'short', year: 'numeric' })}
                  </td>
                  <td style={{ padding: '9px 12px', fontSize: 12 }}>{inv.consignee_name || '—'}</td>
                  <td style={{ padding: '9px 12px', fontSize: 12, fontWeight: 500 }}>{fmt(inv.total_amount)}</td>
                  <td style={{ padding: '9px 12px', fontSize: 12, color: '#16a34a' }}>{fmt(inv.amount_paid)}</td>
                  <td style={{ padding: '9px 12px', fontSize: 12, fontWeight: bal > 0 ? 500 : 400, color: bal > 0 ? '#d97706' : '#16a34a' }}>
                    {bal > 0 ? fmt(bal) : '—'}
                  </td>
                  <td style={{ padding: '9px 12px' }}>
                    <Chip label={inv.payment_status} size="small" color={PAY_COLOR[inv.payment_status] || 'default'}
                      sx={{ fontSize: 11, textTransform: 'capitalize' }} />
                    {+inv.discount_amount > 0 && (
                      <div style={{ fontSize: 9, color: '#b45309', marginTop: 3 }}>{fmt(inv.discount_amount)} discounted</div>
                    )}
                  </td>
                  <td style={{ padding: '9px 12px', whiteSpace: 'nowrap' }}>
                    <button onClick={() => handleView(inv)}
                      style={{ marginRight: 5, padding: '3px 9px', border: '0.5px solid #e2e6ef', borderRadius: 4, fontSize: 11, cursor: 'pointer', background: '#fff' }}>
                      View / Print
                    </button>
                    {inv.payment_status !== 'paid' && (
                      <button onClick={() => openPay(inv)}
                        style={{ padding: '3px 9px', background: '#16a34a', color: '#fff', border: 'none', borderRadius: 4, fontSize: 11, cursor: 'pointer' }}>
                        Record payment
                      </button>
                    )}
                  </td>
                </tr>
              );
            })}
            {!filtered.length && (
              <tr><td colSpan={8} style={{ padding: '32px', textAlign: 'center', color: '#6b7a99', fontSize: 12 }}>
                {tab === 0 ? 'No invoices yet. Save a trip to auto-generate one.' : 'No invoices in this category.'}
              </td></tr>
            )}
          </tbody>
        </table>
      </Box>

      {/* Record payment dialog */}
      <Dialog open={!!payInv} onClose={() => setPayInv(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontSize: 15, fontWeight: 500 }}>Record payment received</DialogTitle>
        <DialogContent sx={{ pt: 1 }}>
          {payInv && (
            <Box>
              <Box sx={{ bgcolor: '#f8fafc', borderRadius: '6px', p: '12px', mb: 2 }}>
                <Typography sx={{ fontSize: 13, fontWeight: 500, mb: 0.3 }}>{payInv.invoice_number}</Typography>
                <Typography sx={{ fontSize: 12, color: '#6b7a99', mb: 1 }}>
                  {payInv.consignee_name} · {displayDate(payInv.invoice_date)}
                </Typography>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, mb: 0.4 }}>
                  <span style={{ color: '#6b7a99' }}>Invoice total</span>
                  <span style={{ fontWeight: 500 }}>{fmt(payInv.total_amount)}</span>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, mb: 0.4 }}>
                  <span style={{ color: '#6b7a99' }}>Already received</span>
                  <span style={{ color: '#16a34a', fontWeight: 500 }}>{fmt(payInv.amount_paid)}</span>
                </Box>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, borderTop: '0.5px solid #e2e6ef', pt: 0.8, mt: 0.5 }}>
                  <span style={{ color: '#6b7a99' }}>Still to collect</span>
                  <span style={{ color: '#d97706', fontWeight: 600 }}>
                    {fmt(Math.max(0, (+payInv.total_amount || 0) - (+payInv.amount_paid || 0) - (+payInv.discount_amount || 0)))}
                  </span>
                </Box>
              </Box>
              <TextField
                label="Amount received now ₹"
                type="number"
                fullWidth
                value={payAmount}
                onChange={e => { setPayAmount(e.target.value); setPayMode(null); }}
                autoFocus
                helperText="Full or partial amount received from consignee"
                inputProps={{ min: 1 }}
              />

              {(() => {
                if (+payInv.discount_amount > 0) return null; // discount already locked in, nothing more to decide
                const total = +payInv.total_amount || 0;
                const newPaid = Math.min(+payInv.amount_paid + (+payAmount || 0), total);
                const shortfall = Math.max(0, total - newPaid);
                if (shortfall <= 0) return null;
                return (
                  <Box sx={{ bgcolor: '#f8fafc', borderRadius: '6px', p: '12px', mt: 1.5 }}>
                    <Typography sx={{ fontSize: 12, fontWeight: 500, mb: 1 }}>
                      Balance of {fmt(shortfall)} not collected. What should happen to it?
                    </Typography>
                    <Box sx={{ display: 'flex', gap: 1, mb: payMode === 'discount' ? 1.5 : 0 }}>
                      <Button
                        fullWidth size="small" variant={payMode === 'recover' ? 'contained' : 'outlined'}
                        onClick={() => setPayMode('recover')}
                        sx={payMode === 'recover' ? { bgcolor: '#1a2744' } : { color: '#374151', borderColor: '#e2e6ef' }}>
                        Recover later
                      </Button>
                      <Button
                        fullWidth size="small" variant={payMode === 'discount' ? 'contained' : 'outlined'}
                        onClick={() => setPayMode('discount')}
                        sx={payMode === 'discount' ? { bgcolor: '#1a2744' } : { color: '#374151', borderColor: '#e2e6ef' }}>
                        Give discount now
                      </Button>
                    </Box>
                    {payMode === 'recover' && (
                      <Typography sx={{ fontSize: 11, color: '#6b7a99' }}>
                        Invoice stays partial. The remaining amount will appear in your dues follow-up.
                      </Typography>
                    )}
                    {payMode === 'discount' && (
                      <Box>
                        <TextField
                          select fullWidth size="small" label="Reason for discount"
                          value={discountReason}
                          onChange={e => setDiscountReason(e.target.value)}
                          sx={{ mb: 1.2 }}>
                          <MenuItem value="">Select a reason</MenuItem>
                          <MenuItem value="Kata deduction disputed">Kata deduction disputed</MenuItem>
                          <MenuItem value="Detention charge disputed">Detention charge disputed</MenuItem>
                          <MenuItem value="Rate negotiation">Rate negotiation</MenuItem>
                          <MenuItem value="Other">Other</MenuItem>
                        </TextField>
                        {discountReason === 'Other' && (
                          <TextField
                            fullWidth size="small" label="Specify reason"
                            placeholder="Describe the reason for this discount"
                            value={otherReason}
                            onChange={e => setOtherReason(e.target.value)}
                            sx={{ mb: 1.2 }} />
                        )}
                        <Typography sx={{ fontSize: 11, color: '#6b7a99' }}>
                          This is a one-time discount. Once confirmed, the invoice closes as fully settled and can't be reopened for further discount.
                        </Typography>
                      </Box>
                    )}
                  </Box>
                );
              })()}
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
          <Button onClick={() => { setPayInv(null); setPayMode(null); setDiscountReason(''); setOtherReason(''); }} sx={{ color: '#6b7a99' }}>Cancel</Button>
          <Button variant="contained" onClick={confirmPay} disabled={saving}
            sx={{ bgcolor: '#1a2744', minWidth: 140 }}>
            {saving ? 'Saving...' : payMode === 'discount' ? 'Confirm receipt and close invoice' : 'Confirm receipt'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
