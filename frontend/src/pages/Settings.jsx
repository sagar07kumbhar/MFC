import React, { useEffect, useState } from 'react';
import { Box, Typography, TextField, Button, MenuItem, Grid, Divider } from '@mui/material';
import api from '../utils/api';
import { useToast } from '../components/Toast';

function validate(form) {
  const e = {};
  if (!form.business_name?.trim()) e.business_name = 'Required';

  if (form.gstin?.trim() && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(form.gstin.trim().toUpperCase()))
    e.gstin = 'Invalid GSTIN format (e.g. 27AAACB1866J1ZP)';

  if (form.pan?.trim() && !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(form.pan.trim().toUpperCase()))
    e.pan = 'Invalid PAN format (e.g. AAACB1866J)';

  if (form.phone?.trim() && !/^[6-9]\d{9}$/.test(form.phone.trim()))
    e.phone = 'Enter valid 10-digit mobile number';

  if (form.email?.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()))
    e.email = 'Enter valid email address';

  if (form.bank_ifsc?.trim() && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(form.bank_ifsc.trim().toUpperCase()))
    e.bank_ifsc = 'Invalid IFSC format (e.g. ICIC0002305)';

  if (form.bank_account?.trim() && !/^\d{9,18}$/.test(form.bank_account.trim()))
    e.bank_account = 'Account number should be 9-18 digits';

  const dpk = +form.driver_pay_per_km;
  if (form.driver_pay_per_km !== undefined && form.driver_pay_per_km !== '' && (isNaN(dpk) || dpk < 0))
    e.driver_pay_per_km = 'Must be 0 or greater';

  const comm = +form.default_commission_percent;
  if (form.default_commission_percent !== undefined && form.default_commission_percent !== '' && (isNaN(comm) || comm < 0 || comm > 100))
    e.default_commission_percent = 'Must be between 0-100';

  if (!form.invoice_prefix?.trim()) e.invoice_prefix = 'Required';
  if (!form.trip_number_prefix?.trim()) e.trip_number_prefix = 'Required';

  return e;
}

export default function Settings() {
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [saving, setSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState(null);
  const showToast = useToast();

  useEffect(() => { api.get('/settings').then(r => setForm(r.data)); }, []);

  const f = (k, v) => {
    const updated = { ...form, [k]: v };
    setForm(updated);
    if (touched[k]) setErrors(validate(updated));
  };

  const blur = k => {
    setTouched(p => ({ ...p, [k]: true }));
    setErrors(validate(form));
  };

  const save = async () => {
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
      const payload = {
        ...form,
        gstin: form.gstin?.trim().toUpperCase() || '',
        pan: form.pan?.trim().toUpperCase() || '',
        bank_ifsc: form.bank_ifsc?.trim().toUpperCase() || '',
      };
      await api.put('/settings', payload);
      setForm(payload);
      setLastSaved(new Date());
      showToast('Settings saved', 'success');
    } catch { showToast('Failed to save. Try again.', 'error'); }
    finally { setSaving(false); }
  };

  const Section = ({ title }) => (
    <Typography sx={{ fontSize: 11, fontWeight: 500, color: '#6b7a99', textTransform: 'uppercase', letterSpacing: '0.05em', mt: 2, mb: 1.5 }}>{title}</Typography>
  );

  return (
    <Box>
      <Box sx={{ bgcolor: '#fff', borderRadius: '8px', border: '0.5px solid #e2e6ef', p: '20px', maxWidth: 720 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 2 }}>
          <Typography sx={{ fontSize: 15, fontWeight: 500 }}>Business Settings</Typography>
          {lastSaved && <Typography sx={{ fontSize: 11, color: '#16a34a' }}>Saved at {lastSaved.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</Typography>}
        </Box>

        <Section title="Business Details" />
        <Grid container spacing={1.5}>
          <Grid item xs={6}>
            <TextField label="Business Name *" fullWidth value={form.business_name || ''} onChange={e => f('business_name', e.target.value)}
              onBlur={() => blur('business_name')} error={touched.business_name && !!errors.business_name} helperText={touched.business_name && errors.business_name} />
          </Grid>
          <Grid item xs={6}><TextField label="Owner Name" fullWidth value={form.owner_name || ''} onChange={e => f('owner_name', e.target.value)} /></Grid>
          <Grid item xs={6}>
            <TextField label="GSTIN" fullWidth value={form.gstin || ''} onChange={e => f('gstin', e.target.value.toUpperCase())}
              onBlur={() => blur('gstin')} error={touched.gstin && !!errors.gstin} helperText={touched.gstin && errors.gstin}
              placeholder="27AAACB1866J1ZP" inputProps={{ maxLength: 15 }} />
          </Grid>
          <Grid item xs={6}>
            <TextField label="PAN" fullWidth value={form.pan || ''} onChange={e => f('pan', e.target.value.toUpperCase())}
              onBlur={() => blur('pan')} error={touched.pan && !!errors.pan} helperText={touched.pan && errors.pan}
              placeholder="AAACB1866J" inputProps={{ maxLength: 10 }} />
          </Grid>
          <Grid item xs={6}>
            <TextField label="Phone" fullWidth value={form.phone || ''} onChange={e => f('phone', e.target.value.replace(/\D/, ''))}
              onBlur={() => blur('phone')} error={touched.phone && !!errors.phone} helperText={touched.phone && errors.phone}
              inputProps={{ maxLength: 10 }} />
          </Grid>
          <Grid item xs={6}>
            <TextField label="Email" fullWidth value={form.email || ''} onChange={e => f('email', e.target.value)}
              onBlur={() => blur('email')} error={touched.email && !!errors.email} helperText={touched.email && errors.email} />
          </Grid>
          <Grid item xs={6}><TextField label="City" fullWidth value={form.city || ''} onChange={e => f('city', e.target.value)} /></Grid>
          <Grid item xs={6}><TextField label="State" fullWidth value={form.state || ''} onChange={e => f('state', e.target.value)} /></Grid>
          <Grid item xs={12}><TextField label="Address" fullWidth multiline rows={2} value={form.address || ''} onChange={e => f('address', e.target.value)} /></Grid>
        </Grid>

        <Divider sx={{ my: 2.5 }} />
        <Section title="Bank Details" />
        <Grid container spacing={1.5}>
          <Grid item xs={4}><TextField label="Bank Name" fullWidth value={form.bank_name || ''} onChange={e => f('bank_name', e.target.value)} /></Grid>
          <Grid item xs={4}>
            <TextField label="Account Number" fullWidth value={form.bank_account || ''} onChange={e => f('bank_account', e.target.value.replace(/\D/, ''))}
              onBlur={() => blur('bank_account')} error={touched.bank_account && !!errors.bank_account} helperText={touched.bank_account && errors.bank_account}
              inputProps={{ maxLength: 18 }} />
          </Grid>
          <Grid item xs={4}>
            <TextField label="IFSC Code" fullWidth value={form.bank_ifsc || ''} onChange={e => f('bank_ifsc', e.target.value.toUpperCase())}
              onBlur={() => blur('bank_ifsc')} error={touched.bank_ifsc && !!errors.bank_ifsc} helperText={touched.bank_ifsc && errors.bank_ifsc}
              placeholder="ICIC0002305" inputProps={{ maxLength: 11 }} />
          </Grid>
        </Grid>

        <Divider sx={{ my: 2.5 }} />
        <Section title="Business Rules" />
        <Grid container spacing={1.5}>
          <Grid item xs={4}>
            <TextField label="Driver Pay per KM (₹) *" type="number" fullWidth value={form.driver_pay_per_km ?? 5} onChange={e => f('driver_pay_per_km', e.target.value)}
              onBlur={() => blur('driver_pay_per_km')} error={touched.driver_pay_per_km && !!errors.driver_pay_per_km} helperText={touched.driver_pay_per_km && errors.driver_pay_per_km}
              inputProps={{ min: 0, step: 0.5 }} />
          </Grid>
          <Grid item xs={4}>
            <TextField label="Default Commission %" type="number" fullWidth value={form.default_commission_percent ?? 10} onChange={e => f('default_commission_percent', e.target.value)}
              onBlur={() => blur('default_commission_percent')} error={touched.default_commission_percent && !!errors.default_commission_percent} helperText={touched.default_commission_percent && errors.default_commission_percent}
              inputProps={{ min: 0, max: 100, step: 0.5 }} />
          </Grid>
          <Grid item xs={4}>
            <TextField select label="Default GST" fullWidth value={form.gst_default || 'exempt'} onChange={e => f('gst_default', e.target.value)}>
              <MenuItem value="exempt">Exempt</MenuItem>
              <MenuItem value="cgst_sgst">CGST+SGST</MenuItem>
              <MenuItem value="igst">IGST</MenuItem>
            </TextField>
          </Grid>
          <Grid item xs={4}>
            <TextField label="Invoice Prefix *" fullWidth value={form.invoice_prefix || 'INV'} onChange={e => f('invoice_prefix', e.target.value.toUpperCase())}
              onBlur={() => blur('invoice_prefix')} error={touched.invoice_prefix && !!errors.invoice_prefix} helperText={touched.invoice_prefix && errors.invoice_prefix}
              inputProps={{ maxLength: 10 }} />
          </Grid>
          <Grid item xs={4}>
            <TextField label="Trip Number Prefix *" fullWidth value={form.trip_number_prefix || 'TRIP'} onChange={e => f('trip_number_prefix', e.target.value.toUpperCase())}
              onBlur={() => blur('trip_number_prefix')} error={touched.trip_number_prefix && !!errors.trip_number_prefix} helperText={touched.trip_number_prefix && errors.trip_number_prefix}
              inputProps={{ maxLength: 10 }} />
          </Grid>
        </Grid>

        <Box sx={{ mt: 1, p: '8px 12px', bgcolor: '#eff6ff', borderRadius: '6px', border: '0.5px solid #bfdbfe' }}>
          <Typography sx={{ fontSize: 11, color: '#1e40af' }}>
            Driver pay per KM applies to all new and edited owned trips. Existing saved trips keep their original calculated amount.
          </Typography>
        </Box>

        <Box sx={{ mt: 3 }}>
          <Button variant="contained" onClick={save} disabled={saving} sx={{ bgcolor: '#1a2744', fontSize: 13, px: 3, minWidth: 140, '&:hover': { bgcolor: '#243156' } }}>
            {saving ? 'Saving...' : 'Save settings'}
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
