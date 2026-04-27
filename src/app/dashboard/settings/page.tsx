'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import {
  Box, Paper, Typography, Grid, Card, CardContent, Button, TextField,
  Switch, FormControlLabel, CircularProgress, Alert, Snackbar, Divider,
  Tabs, Tab, Chip, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Tooltip, IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
} from '@mui/material'
import { Save, Power, RotateCcw, Pencil, Trash2 } from 'lucide-react'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'

const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1' })
api.interceptors.request.use(cfg => { const t = localStorage.getItem('admin_token'); if (t) cfg.headers.Authorization = `Bearer ${t}`; return cfg })

function SettingField({ label, value, type = 'text', onChange }: { label: string; value: any; type?: string; onChange: (v: any) => void }) {
  if (type === 'boolean') return (
    <FormControlLabel control={<Switch checked={!!value} onChange={e => onChange(e.target.checked)} />} label={label} />
  )
  return <TextField fullWidth label={label} type={type} value={value ?? ''} onChange={e => onChange(type === 'number' ? parseFloat(e.target.value) : e.target.value)} size="small" />
}

export default function SettingsPage() {
  const [tab, setTab] = useState(0)
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' })
  const [maintenance, setMaintenance] = useState(false)
  const [maintenanceMsg, setMaintenanceMsg] = useState('')
  const [newRate, setNewRate] = useState('')
  const qc = useQueryClient()

  const { data: settingsData, isLoading } = useQuery({
    queryKey: ['platform-settings'],
    queryFn: () => api.get('/admin/settings').then(r => r.data),
  })

  const settings = settingsData?.data || {}

  const { data: financialData } = useQuery({
    queryKey: ['financial-settings'],
    queryFn: () => api.get('/admin/settings/financial/config').then(r => r.data),
  })

  const saveMut = useMutation({
    mutationFn: ({ category, key, value }: { category: string; key: string; value: any }) =>
      api.put(`/admin/settings/${category}/${key}`, { value }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['platform-settings'] }); setSnackbar({ open: true, message: 'Setting saved', severity: 'success' }) },
    onError: (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Failed to save', severity: 'error' }),
  })

  const maintenanceMut = useMutation({
    mutationFn: () => api.post('/admin/settings/maintenance', { enabled: maintenance, message: maintenanceMsg }),
    onSuccess: () => setSnackbar({ open: true, message: `Maintenance mode ${maintenance ? 'enabled' : 'disabled'}`, severity: 'success' }),
    onError: (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Failed', severity: 'error' }),
  })

  const saveFinancialMut = useMutation({
    mutationFn: (data: any) => api.put('/admin/settings/financial/config', data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['financial-settings'] }); setSnackbar({ open: true, message: 'Financial settings saved', severity: 'success' }) },
    onError: (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Failed', severity: 'error' }),
  })

  const { data: rateData, isLoading: rateLoading } = useQuery({
    queryKey: ['exchange-rate'],
    queryFn: () => api.get('/admin/exchange-rate').then(r => r.data),
    refetchInterval: 60000,
  })

  const updateRateMut = useMutation({
    mutationFn: (rate: number) => api.put('/admin/exchange-rate', { rate }),
    onSuccess: (_, rate) => {
      qc.invalidateQueries({ queryKey: ['exchange-rate'] })
      setSnackbar({ open: true, message: `EUR/NGN rate set to ₦${rate.toLocaleString()}`, severity: 'success' })
      setNewRate('')
    },
    onError: (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Failed to update rate', severity: 'error' }),
  })

  const sections = [
    {
      label: 'General', fields: [
        { category: 'general', key: 'platform_name', label: 'Platform Name', type: 'text' },
        { category: 'general', key: 'support_email', label: 'Support Email', type: 'text' },
        { category: 'general', key: 'support_phone', label: 'Support Phone', type: 'text' },
        { category: 'general', key: 'timezone', label: 'Timezone', type: 'text' },
        { category: 'general', key: 'default_currency', label: 'Default Currency', type: 'text' },
      ]
    },
    {
      label: 'Security', fields: [
        { category: 'security', key: 'require_2fa', label: 'Require 2FA for Admins', type: 'boolean' },
        { category: 'security', key: 'session_timeout_minutes', label: 'Session Timeout (minutes)', type: 'number' },
        { category: 'security', key: 'max_login_attempts', label: 'Max Login Attempts', type: 'number' },
        { category: 'security', key: 'password_min_length', label: 'Min Password Length', type: 'number' },
        { category: 'security', key: 'enable_fraud_detection', label: 'Enable Fraud Detection', type: 'boolean' },
        { category: 'security', key: 'fraud_score_threshold', label: 'Fraud Score Threshold (0-100)', type: 'number' },
        { category: 'security', key: 'auto_isolate_high_risk', label: 'Auto-Isolate High Risk Users', type: 'boolean' },
      ]
    },
    {
      label: 'Withdrawals', fields: [
        { category: 'withdrawals', key: 'min_withdrawal', label: 'Minimum Withdrawal (₦)', type: 'number' },
        { category: 'withdrawals', key: 'max_withdrawal', label: 'Maximum Withdrawal (₦)', type: 'number' },
        { category: 'withdrawals', key: 'daily_limit', label: 'Daily Withdrawal Limit (₦)', type: 'number' },
        { category: 'withdrawals', key: 'processing_hours', label: 'Processing Time (hours)', type: 'number' },
        { category: 'withdrawals', key: 'require_admin_approval', label: 'Require Admin Approval', type: 'boolean' },
        { category: 'withdrawals', key: 'withdrawal_fee_percent', label: 'Withdrawal Fee (%)', type: 'number' },
      ]
    },
    {
      label: 'Deposits', fields: [
        { category: 'deposits', key: 'min_deposit', label: 'Minimum Deposit (₦)', type: 'number' },
        { category: 'deposits', key: 'max_deposit', label: 'Maximum Deposit (₦)', type: 'number' },
        { category: 'deposits', key: 'deposit_fee_percent', label: 'Deposit Fee (%)', type: 'number' },
        { category: 'deposits', key: 'auto_approve_below', label: 'Auto-Approve Below (₦)', type: 'number' },
      ]
    },
    {
      label: 'Investments', fields: [
        { category: 'investments', key: 'min_investment', label: 'Minimum Investment (₦)', type: 'number' },
        { category: 'investments', key: 'max_investment', label: 'Maximum Investment (₦)', type: 'number' },
        { category: 'investments', key: 'early_withdrawal_penalty', label: 'Early Withdrawal Penalty (%)', type: 'number' },
        { category: 'investments', key: 'allow_early_withdrawal', label: 'Allow Early Withdrawal', type: 'boolean' },
        { category: 'investments', key: 'roi_payout_time', label: 'ROI Payout Time (hour 0-23)', type: 'number' },
      ]
    },
    {
      label: 'Notifications', fields: [
        { category: 'notifications', key: 'email_enabled', label: 'Email Notifications', type: 'boolean' },
        { category: 'notifications', key: 'sms_enabled', label: 'SMS Notifications', type: 'boolean' },
        { category: 'notifications', key: 'push_enabled', label: 'Push Notifications', type: 'boolean' },
        { category: 'notifications', key: 'telegram_enabled', label: 'Telegram Notifications', type: 'boolean' },
      ]
    },
    {
      label: 'Referrals', fields: [
        { category: 'referrals', key: 'referral_commission_rate', label: 'Referral Commission Rate (%)', type: 'number' },
        { category: 'referrals', key: 'referral_enabled', label: 'Enable Referral System', type: 'boolean' },
        { category: 'referrals', key: 'min_deposit_for_commission', label: 'Min Deposit for Commission (₦)', type: 'number' },
      ]
    },
  ]

  // Rate limits queries and mutations
  const { data: rateLimitsData, isLoading: rateLimitsLoading } = useQuery({
    queryKey: ['api-rate-limits'],
    queryFn: () => api.get('/admin/rate-limits').then(r => r.data),
  })

  const [editingLimits, setEditingLimits] = useState<Record<string, { max: number; windowSeconds: number }>>({})

  const updateRateLimitMut = useMutation({
    mutationFn: (limits: Record<string, { max?: number; windowSeconds?: number }>) =>
      api.put('/admin/rate-limits', { limits }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['api-rate-limits'] })
      setSnackbar({ open: true, message: 'Rate limits updated', severity: 'success' })
      setEditingLimits({})
    },
    onError: (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Failed', severity: 'error' }),
  })

  const resetRateLimitMut = useMutation({
    mutationFn: (prefix: string) => api.delete(`/admin/rate-limits/${prefix}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['api-rate-limits'] }); setSnackbar({ open: true, message: 'Reset to default', severity: 'success' }) },
    onError: (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Failed', severity: 'error' }),
  })

  const currentSection = sections[tab]

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="h4">Platform Settings</Typography>
            <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
              <Chip label={maintenance ? 'MAINTENANCE ON' : 'LIVE'} color={maintenance ? 'error' : 'success'} />
            </Box>
          </Box>

          {/* Maintenance Mode */}
          <Paper sx={{ p: 2, mb: 3, border: maintenance ? '2px solid #f44336' : undefined }}>
            <Typography variant="h6" gutterBottom>Maintenance Mode</Typography>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={6}>
                <TextField fullWidth size="small" label="Maintenance Message" value={maintenanceMsg}
                  onChange={e => setMaintenanceMsg(e.target.value)} placeholder="Platform is under maintenance…" />
              </Grid>
              <Grid item xs={6} md={3}>
                <FormControlLabel control={<Switch checked={maintenance} onChange={e => setMaintenance(e.target.checked)} color="error" />}
                  label={maintenance ? 'Maintenance ON' : 'Maintenance OFF'} />
              </Grid>
              <Grid item xs={6} md={3}>
                <Button variant="contained" color={maintenance ? 'error' : 'primary'} startIcon={<Power size={16} />}
                  disabled={maintenanceMut.isPending} onClick={() => maintenanceMut.mutate()}>
                  {maintenanceMut.isPending ? <CircularProgress size={20} /> : 'Apply'}
                </Button>
              </Grid>
            </Grid>
          </Paper>

          {/* Exchange Rate Control */}
          <Paper sx={{ p: 2, mb: 3, border: '1px solid #e0e0e0' }}>
            <Typography variant="h6" gutterBottom>💱 EUR / NGN Exchange Rate</Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
              This rate is used when users deposit via Paystack. The amount they entered in <strong>€ EUR</strong> is
              converted to <strong>₦ NGN</strong> at this rate before charging.
            </Typography>

            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={3}>
                <Card variant="outlined" sx={{ textAlign: 'center', p: 1 }}>
                  <Typography variant="caption" color="textSecondary">Current Rate</Typography>
                  <Typography variant="h5" color="primary" fontWeight="bold">
                    {rateLoading ? <CircularProgress size={20} /> : `₦${(rateData?.data?.rate || 1650).toLocaleString()}`}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">per €1</Typography>
                  {rateData?.data?.updated_at && (
                    <Typography variant="caption" display="block" color="textSecondary">
                      Updated: {new Date(rateData.data.updated_at).toLocaleString()}
                    </Typography>
                  )}
                </Card>
              </Grid>

              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  label="New Rate (₦ per €1)"
                  type="number"
                  value={newRate}
                  onChange={e => setNewRate(e.target.value)}
                  placeholder="e.g. 1650"
                  size="small"
                  inputProps={{ min: 1, step: 1 }}
                  helperText={newRate ? `€100 = ₦${(parseFloat(newRate) * 100).toLocaleString()}` : 'Enter the NGN equivalent of 1 EUR'}
                />
              </Grid>

              <Grid item xs={12} md={3}>
                <Button
                  variant="contained"
                  startIcon={updateRateMut.isPending ? <CircularProgress size={16} /> : <Save size={16} />}
                  disabled={!newRate || parseFloat(newRate) <= 0 || updateRateMut.isPending}
                  onClick={() => updateRateMut.mutate(parseFloat(newRate))}
                >
                  Set Rate
                </Button>
              </Grid>

              <Grid item xs={12}>
                <Alert severity="info" sx={{ mt: 1 }}>
                  Example: If rate is <strong>₦1,650</strong> and user deposits <strong>€100</strong>,
                  Paystack will charge them <strong>₦165,000</strong>. After payment, their balance is credited <strong>€100</strong>.
                </Alert>
              </Grid>
            </Grid>
          </Paper>

          {/* Settings Tabs */}
          <Paper sx={{ mb: 2 }}>
            <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable">
              {sections.map(s => <Tab key={s.label} label={s.label} />)}
              <Tab label="🚦 Rate Limits" />
              <Tab label="💰 Preset Amounts" />
            </Tabs>
          </Paper>

          {/* Rate Limits Tab */}
          {tab === sections.length && (
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>API Rate Limits</Typography>
              <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
                Control how many requests each route allows per time window. Changes take effect within 60 seconds.
              </Typography>
              {rateLimitsLoading ? <CircularProgress /> : (
                <>
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Route</TableCell>
                          <TableCell>Description</TableCell>
                          <TableCell align="center">Max Requests</TableCell>
                          <TableCell align="center">Window (seconds)</TableCell>
                          <TableCell align="center">Status</TableCell>
                          <TableCell align="center">Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {(rateLimitsData?.data?.limits || []).map((limit: any) => {
                          const editing = editingLimits[limit.prefix]
                          return (
                            <TableRow key={limit.prefix} hover>
                              <TableCell>
                                <Typography variant="body2" fontWeight="medium">{limit.label}</Typography>
                                <Typography variant="caption" fontFamily="monospace" color="textSecondary">{limit.prefix}</Typography>
                              </TableCell>
                              <TableCell><Typography variant="caption">{limit.description}</Typography></TableCell>
                              <TableCell align="center">
                                <TextField
                                  size="small"
                                  type="number"
                                  value={editing?.max ?? limit.current.max}
                                  onChange={e => setEditingLimits(prev => ({
                                    ...prev,
                                    [limit.prefix]: { max: parseInt(e.target.value), windowSeconds: prev[limit.prefix]?.windowSeconds ?? limit.current.windowSeconds }
                                  }))}
                                  inputProps={{ min: 1, style: { width: 70, textAlign: 'center' } }}
                                />
                              </TableCell>
                              <TableCell align="center">
                                <TextField
                                  size="small"
                                  type="number"
                                  value={editing?.windowSeconds ?? limit.current.windowSeconds}
                                  onChange={e => setEditingLimits(prev => ({
                                    ...prev,
                                    [limit.prefix]: { max: prev[limit.prefix]?.max ?? limit.current.max, windowSeconds: parseInt(e.target.value) }
                                  }))}
                                  inputProps={{ min: 1, style: { width: 90, textAlign: 'center' } }}
                                />
                              </TableCell>
                              <TableCell align="center">
                                <Chip
                                  label={limit.overridden ? 'Custom' : 'Default'}
                                  color={limit.overridden ? 'primary' : 'default'}
                                  size="small"
                                />
                              </TableCell>
                              <TableCell align="center">
                                <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
                                  <Tooltip title="Save changes">
                                    <span>
                                      <IconButton size="small" color="primary"
                                        disabled={!editingLimits[limit.prefix] || updateRateLimitMut.isPending}
                                        onClick={() => updateRateLimitMut.mutate({ [limit.prefix]: editingLimits[limit.prefix] })}>
                                        <Save size={14} />
                                      </IconButton>
                                    </span>
                                  </Tooltip>
                                  {limit.overridden && (
                                    <Tooltip title="Reset to default">
                                      <span>
                                        <IconButton size="small" color="warning"
                                          disabled={resetRateLimitMut.isPending}
                                          onClick={() => resetRateLimitMut.mutate(limit.prefix)}>
                                          <RotateCcw size={14} />
                                        </IconButton>
                                      </span>
                                    </Tooltip>
                                  )}
                                </Box>
                              </TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </TableContainer>
                  <Box sx={{ mt: 2, display: 'flex', gap: 1 }}>
                    <Button variant="contained" disabled={Object.keys(editingLimits).length === 0 || updateRateLimitMut.isPending}
                      onClick={() => updateRateLimitMut.mutate(editingLimits)}>
                      {updateRateLimitMut.isPending ? <CircularProgress size={20} /> : 'Save All Changes'}
                    </Button>
                    <Button variant="outlined" onClick={() => setEditingLimits({})}>Reset Edits</Button>
                  </Box>
                </>
              )}
            </Paper>
          )}

          {/* Settings content for other tabs */}
          {tab === sections.length + 1 && <PresetAmountsTab />}

          {tab < sections.length && (
            isLoading ? <CircularProgress /> : (
              <Paper sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom>{currentSection.label} Settings</Typography>
                <Divider sx={{ mb: 3 }} />
                <Grid container spacing={3}>
                  {currentSection.fields.map(f => (
                    <Grid item xs={12} md={6} key={f.key}>
                      <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
                        <Box sx={{ flex: 1 }}>
                          <SettingField
                            label={f.label}
                            type={f.type}
                            value={settings[f.category]?.[f.key] ?? settings[f.key] ?? ''}
                            onChange={v => saveMut.mutate({ category: f.category, key: f.key, value: v })}
                          />
                        </Box>
                        {f.type !== 'boolean' && (
                          <Button size="small" variant="outlined" startIcon={<Save size={14} />}
                            onClick={() => saveMut.mutate({ category: f.category, key: f.key, value: settings[f.category]?.[f.key] ?? settings[f.key] })}>
                            Save
                          </Button>
                        )}
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              </Paper>
            )
          )}

          <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>
            <Alert severity={snackbar.severity} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>{snackbar.message}</Alert>
          </Snackbar>
        </Box>
      </DashboardLayout>
    </ProtectedRoute>
  )
}

// ── Preset Amounts Tab ────────────────────────────────────────────────────────
function PresetAmountsTab() {
  const qc = useQueryClient()
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' })
  const [activeType, setActiveType] = useState<'deposit' | 'withdrawal'>('deposit')
  const [dialog, setDialog] = useState<{ open: boolean; editing: any | null }>({ open: false, editing: null })
  const [form, setForm] = useState({ amount: '', label: '', sort_order: '0', is_active: true })

  const ok = (msg: string) => { setSnackbar({ open: true, message: msg, severity: 'success' }); qc.invalidateQueries({ queryKey: ['presets'] }) }
  const err = (e: any) => setSnackbar({ open: true, message: e?.response?.data?.message || 'Failed', severity: 'error' })

  const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1' })
  api.interceptors.request.use((cfg: any) => { const t = localStorage.getItem('admin_token'); if (t) cfg.headers.Authorization = `Bearer ${t}`; return cfg })

  const { data, isLoading } = useQuery({
    queryKey: ['presets', activeType],
    queryFn: () => api.get(`/admin/preset-amounts?type=${activeType}`).then(r => r.data),
    refetchInterval: 30000,
  })

  const createMut = useMutation({
    mutationFn: () => api.post('/admin/preset-amounts', {
      type: activeType,
      amount: parseFloat(form.amount),
      label: form.label || `€${form.amount}`,
      is_active: form.is_active,
      sort_order: parseInt(form.sort_order) || 0,
    }),
    onSuccess: () => { ok('Preset created'); setDialog({ open: false, editing: null }) },
    onError: err,
  })

  const updateMut = useMutation({
    mutationFn: () => api.put(`/admin/preset-amounts/${dialog.editing?._id}`, {
      amount: parseFloat(form.amount),
      label: form.label,
      is_active: form.is_active,
      sort_order: parseInt(form.sort_order) || 0,
    }),
    onSuccess: () => { ok('Preset updated'); setDialog({ open: false, editing: null }) },
    onError: err,
  })

  const toggleMut = useMutation({
    mutationFn: (id: string) => api.patch(`/admin/preset-amounts/${id}/toggle`),
    onSuccess: () => ok('Preset toggled'),
    onError: err,
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/preset-amounts/${id}`),
    onSuccess: () => ok('Preset deleted'),
    onError: err,
  })

  const openCreate = () => {
    setForm({ amount: '', label: '', sort_order: '0', is_active: true })
    setDialog({ open: true, editing: null })
  }

  const openEdit = (preset: any) => {
    setForm({ amount: String(preset.amount), label: preset.label, sort_order: String(preset.sort_order || 0), is_active: preset.is_active })
    setDialog({ open: true, editing: preset })
  }

  const presets = data?.data?.amounts || []

  return (
    <Paper sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
        <Box>
          <Typography variant="h6">Preset Amounts</Typography>
          <Typography variant="body2" color="textSecondary">
            Users can only select from these amounts. Disabled presets are hidden from users.
          </Typography>
        </Box>
        <Button variant="contained" onClick={openCreate}>+ Add Preset</Button>
      </Box>

      <Tabs value={activeType} onChange={(_, v) => setActiveType(v)} sx={{ mb: 2 }}>
        <Tab label="💳 Deposit Amounts" value="deposit" />
        <Tab label="💸 Withdrawal Amounts" value="withdrawal" />
      </Tabs>

      {isLoading ? <CircularProgress /> : (
        <>
          {/* Preview — what users see */}
          <Paper variant="outlined" sx={{ p: 2, mb: 3, bgcolor: 'rgba(108,99,255,0.04)' }}>
            <Typography variant="caption" color="textSecondary" gutterBottom display="block">
              User preview — active {activeType} amounts:
            </Typography>
            <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', mt: 1 }}>
              {presets.filter((p: any) => p.is_active).length === 0
                ? <Typography variant="body2" color="textSecondary">No active presets — users cannot {activeType}</Typography>
                : presets.filter((p: any) => p.is_active).map((p: any) => (
                  <Chip key={p._id} label={p.label || `€${p.amount}`} color="primary" variant="outlined" />
                ))
              }
            </Box>
          </Paper>

          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Amount</TableCell>
                  <TableCell>Label</TableCell>
                  <TableCell align="center">Order</TableCell>
                  <TableCell align="center">Status</TableCell>
                  <TableCell align="center">Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {presets.map((preset: any) => (
                  <TableRow key={preset._id} hover sx={{ opacity: preset.is_active ? 1 : 0.5 }}>
                    <TableCell>
                      <Typography variant="body1" fontWeight="bold" color="primary">€{preset.amount}</Typography>
                    </TableCell>
                    <TableCell>{preset.label}</TableCell>
                    <TableCell align="center">{preset.sort_order ?? 0}</TableCell>
                    <TableCell align="center">
                      <Chip
                        label={preset.is_active ? 'Active' : 'Disabled'}
                        color={preset.is_active ? 'success' : 'default'}
                        size="small"
                        onClick={() => toggleMut.mutate(preset._id)}
                        sx={{ cursor: 'pointer' }}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
                        <Tooltip title="Edit">
                          <IconButton size="small" color="primary" onClick={() => openEdit(preset)}>
                            <Pencil size={14} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Delete">
                          <IconButton size="small" color="error" onClick={() => deleteMut.mutate(preset._id)}>
                            <Trash2 size={14} />
                          </IconButton>
                        </Tooltip>
                      </Box>
                    </TableCell>
                  </TableRow>
                ))}
                {!presets.length && (
                  <TableRow>
                    <TableCell colSpan={5} align="center">
                      <Typography color="textSecondary">No {activeType} presets yet. Add one to restrict user amounts.</Typography>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </>
      )}

      {/* Create / Edit Dialog */}
      <Dialog open={dialog.open} onClose={() => setDialog({ open: false, editing: null })} maxWidth="xs" fullWidth>
        <DialogTitle>{dialog.editing ? 'Edit Preset' : `New ${activeType} Preset`}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField
              fullWidth label="Amount (€)" type="number"
              value={form.amount}
              onChange={e => setForm(f => ({ ...f, amount: e.target.value, label: f.label || `€${e.target.value}` }))}
              inputProps={{ min: 1, step: 1 }}
              required
            />
            <TextField
              fullWidth label="Display Label"
              value={form.label}
              onChange={e => setForm(f => ({ ...f, label: e.target.value }))}
              placeholder={`€${form.amount || '100'}`}
              helperText="What users see on the button"
            />
            <TextField
              fullWidth label="Sort Order" type="number"
              value={form.sort_order}
              onChange={e => setForm(f => ({ ...f, sort_order: e.target.value }))}
              helperText="Lower = appears first"
            />
            <FormControlLabel
              control={<Switch checked={form.is_active} onChange={e => setForm(f => ({ ...f, is_active: e.target.checked }))} color="success" />}
              label={form.is_active ? 'Active (visible to users)' : 'Disabled (hidden from users)'}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialog({ open: false, editing: null })}>Cancel</Button>
          <Button
            variant="contained"
            disabled={!form.amount || parseFloat(form.amount) <= 0 || createMut.isPending || updateMut.isPending}
            onClick={() => dialog.editing ? updateMut.mutate() : createMut.mutate()}
          >
            {createMut.isPending || updateMut.isPending ? <CircularProgress size={20} /> : dialog.editing ? 'Save' : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>
        <Alert severity={snackbar.severity} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>{snackbar.message}</Alert>
      </Snackbar>
    </Paper>
  )
}
