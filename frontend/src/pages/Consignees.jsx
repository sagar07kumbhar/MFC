import React, { useEffect, useState } from 'react';
import { Box, Typography, Button, Dialog, DialogTitle, DialogContent, DialogActions, TextField, Grid } from '@mui/material';
import api from '../utils/api';
import { useToast } from '../components/Toast';

function validate(form) {
  const e = {};
  if (!form.name?.trim()) e.name = 'Company name is required';
  if (!form.phone?.trim()) e.phone = 'Phone is required';
  else if (!/^[6-9]\d{9}$/.test(form.phone.trim())) e.phone = 'Enter valid 10-digit mobile';
  if (form.gstin?.trim() && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(form.gstin.trim()))
    e.gstin = 'Enter valid GSTIN (e.g. 27AAACB1866J1ZP)';
  if (form.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
    e.email = 'Enter valid email';
  return e;
}

export default function Consignees() {
  const [list, setList] = useState([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const showToast = useToast();

  const load = () => api.get('/consignees').then(r => setList(r.data));
  useEffect(() => { load(); }, []);

  const openForm = (c = null) => {
    setEditing(c?.id || null);
    setForm(c || { name: '', gstin: '', address: '', city: '', state: '', phone: '', email: '' });
    setErrors({}); setTouched({});
    setOpen(true);
  };

  const f = (k, v) => {
    setForm(p => ({ ...p, [k]: v }));
    if (touched[k]) setErrors(validate({ ...form, [k]: v }));
  };

  const blur = k => {
    setTouched(p => ({ ...p, [k]: true }));
    setErrors(validate(form));
  };

  const save = async () => {
    // Touch all fields
    const allTouched = {};
    Object.keys(form).forEach(k => allTouched[k] = true);
    setTouched(allTouched);
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      showToast('Fix the errors before saving', 'error');
      return;
    }
    setSaving(true);
    try {
      editing
        ? await api.put(`/consignees/${editing}`, form)
        : await api.post('/consignees', form);
      setOpen(false);
      load();
      showToast(editing ? 'Consignee updated' : 'Consignee added', 'success');
    } catch { showToast('Failed to save. Try again.', 'error'); }
    finally { setSaving(false); }
  };

  const del = async id => {
    if (!confirm('Remove consignee?')) return;
    try { await api.delete(`/consignees/${id}`); load(); showToast('Consignee removed', 'info'); }
    catch { showToast('Failed to remove. Try again.', 'error'); }
  };

  return (
    <Box>
      <Box sx={{ bgcolor: '#fff', borderRadius: '8px', border: '0.5px solid #e2e6ef', overflow: 'hidden' }}>
        <Box sx={{ p: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '0.5px solid #e2e6ef' }}>
          <Typography sx={{ fontSize: 13, fontWeight: 500 }}>Consignees</Typography>
          <Button variant="contained" size="small" onClick={() => openForm()} sx={{ bgcolor: '#1a2744', fontSize: 12 }}>+ Add consignee</Button>
        </Box>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#fafbfc' }}>
              {['Name', 'City', 'State', 'GSTIN', 'Phone', 'Email', 'Actions'].map(h => (
                <th key={h} style={{ padding: '8px 14px', textAlign: 'left', fontSize: 11, fontWeight: 500, color: '#6b7a99', borderBottom: '0.5px solid #e2e6ef' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.map(c => (
              <tr key={c.id} style={{ borderBottom: '0.5px solid #e2e6ef' }}
                onMouseEnter={e => e.currentTarget.style.background = '#f8f9fc'}
                onMouseLeave={e => e.currentTarget.style.background = '#fff'}>
                <td style={{ padding: '9px 14px', fontSize: 12.5, fontWeight: 500 }}>{c.name}</td>
                <td style={{ padding: '9px 14px', fontSize: 12.5 }}>{c.city || '—'}</td>
                <td style={{ padding: '9px 14px', fontSize: 12.5 }}>{c.state || '—'}</td>
                <td style={{ padding: '9px 14px', fontSize: 12.5, color: '#6b7a99', fontFamily: 'monospace' }}>{c.gstin || '—'}</td>
                <td style={{ padding: '9px 14px', fontSize: 12.5 }}>{c.phone}</td>
                <td style={{ padding: '9px 14px', fontSize: 12.5, color: '#6b7a99' }}>{c.email || '—'}</td>
                <td style={{ padding: '9px 14px' }}>
                  <button onClick={() => openForm(c)} style={{ marginRight: 6, padding: '3px 8px', border: '0.5px solid #e2e6ef', borderRadius: 4, fontSize: 11, cursor: 'pointer', background: '#fff' }}>Edit</button>
                  <button onClick={() => del(c.id)} style={{ padding: '3px 8px', border: '0.5px solid #fca5a5', borderRadius: 4, fontSize: 11, cursor: 'pointer', background: '#fff', color: '#dc2626' }}>Remove</button>
                </td>
              </tr>
            ))}
            {!list.length && (
              <tr><td colSpan={7} style={{ padding: '32px', textAlign: 'center', color: '#6b7a99', fontSize: 12.5 }}>No consignees added yet</td></tr>
            )}
          </tbody>
        </table>
      </Box>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontSize: 15, fontWeight: 500 }}>{editing ? 'Edit Consignee' : 'Add Consignee'}</DialogTitle>
        <DialogContent>
          <Grid container spacing={1.5} sx={{ mt: 0.5 }}>
            <Grid item xs={12}>
              <TextField label="Company name *" fullWidth value={form.name || ''}
                onChange={e => f('name', e.target.value)} onBlur={() => blur('name')}
                error={touched.name && !!errors.name} helperText={touched.name && errors.name} />
            </Grid>
            <Grid item xs={6}>
              <TextField label="Phone *" fullWidth value={form.phone || ''}
                onChange={e => f('phone', e.target.value.replace(/\D/, ''))} onBlur={() => blur('phone')}
                error={touched.phone && !!errors.phone} helperText={touched.phone && errors.phone}
                inputProps={{ maxLength: 10 }} />
            </Grid>
            <Grid item xs={6}>
              <TextField label="Email" fullWidth value={form.email || ''}
                onChange={e => f('email', e.target.value)} onBlur={() => blur('email')}
                error={touched.email && !!errors.email} helperText={touched.email && errors.email} />
            </Grid>
            <Grid item xs={6}>
              <TextField label="GSTIN" fullWidth value={form.gstin || ''}
                onChange={e => f('gstin', e.target.value.toUpperCase())} onBlur={() => blur('gstin')}
                error={touched.gstin && !!errors.gstin} helperText={touched.gstin && errors.gstin}
                placeholder="27AAACB1866J1ZP" inputProps={{ maxLength: 15 }} />
            </Grid>
            <Grid item xs={6}>
              <TextField label="City" fullWidth value={form.city || ''}
                onChange={e => f('city', e.target.value)} />
            </Grid>
            <Grid item xs={6}>
              <TextField label="State" fullWidth value={form.state || ''}
                onChange={e => f('state', e.target.value)} />
            </Grid>
            <Grid item xs={6}>
              <TextField label="PAN" fullWidth value={form.pan || ''}
                onChange={e => f('pan', e.target.value.toUpperCase())}
                placeholder="AAACB1866J" inputProps={{ maxLength: 10 }} />
            </Grid>
            <Grid item xs={12}>
              <TextField label="Address" fullWidth multiline rows={2} value={form.address || ''}
                onChange={e => f('address', e.target.value)} />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setOpen(false)} sx={{ color: '#6b7a99' }}>Cancel</Button>
          <Button variant="contained" onClick={save} disabled={saving}
            sx={{ bgcolor: '#1a2744', minWidth: 100 }}>
            {saving ? 'Saving...' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
