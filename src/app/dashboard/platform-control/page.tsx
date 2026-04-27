'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import {
  Box, Paper, Typography, Grid, Card, CardContent, Button, TextField,
  Switch, FormControlLabel, CircularProgress, Alert, Snackbar, Divider,
  Tabs, Tab, Chip, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, IconButton, Dialog, DialogTitle, DialogContent, DialogActions,
  Select, MenuItem, FormControl, InputLabel, RadioGroup, Radio,
} from '@mui/material'
import { Save, Plus, Trash2, Edit, Send, Gift, Palette, Building2, Lock, Unlock, Zap } from 'lucide-react'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'

const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1' })
api.interceptors.request.use(cfg => {
  const t = localStorage.getItem('admin_token'); if (t) cfg.headers.Authorization = `Bearer ${t}`; return cfg
})

const snackInit = { open: false, message: '', severity: 'success' as 'success' | 'error' }

export default function PlatformControlPage() {
  const [tab, setTab] = useState(0)
  const [snackbar, setSnackbar] = useState(snackInit)
  const qc = useQueryClient()

  const ok = (msg: string) => setSnackbar({ open: true, message: msg, severity: 'success' })
  const err = (e: any) => setSnackbar({ open: true, message: e?.response?.data?.message || 'Failed', severity: 'error' })

  const tabs = [
    'Platform', 'Announcements', 'Lock & Earning', 'Bonuses & VIP',
    'Theme', 'Gift Codes', 'Banks', 'Broadcast',
  ]

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ p: 3 }}>
          <Typography variant="h4" gutterBottom>Platform Control</Typography>
          <Paper sx={{ mb: 2 }}>
            <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable">
              {tabs.map(t => <Tab key={t} label={t} />)}
            </Tabs>
          </Paper>

          {tab === 0 && <PlatformNameTab ok={ok} err={err} qc={qc} />}
          {tab === 1 && <AnnouncementsTab ok={ok} err={err} qc={qc} />}
          {tab === 2 && <LockEarningTab ok={ok} err={err} qc={qc} />}
          {tab === 3 && <BonusVIPTab ok={ok} err={err} qc={qc} />}
          {tab === 4 && <ThemeTab ok={ok} err={err} qc={qc} />}
          {tab === 5 && <GiftCodesTab ok={ok} err={err} qc={qc} />}
          {tab === 6 && <BanksTab ok={ok} err={err} qc={qc} />}
          {tab === 7 && <BroadcastTab ok={ok} err={err} qc={qc} />}

          <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={() => setSnackbar(snackInit)}>
            <Alert severity={snackbar.severity} onClose={() => setSnackbar(snackInit)}>{snackbar.message}</Alert>
          </Snackbar>
        </Box>
      </DashboardLayout>
    </ProtectedRoute>
  )
}

// ─── 1. Platform Name ────────────────────────────────────────────────────────
function PlatformNameTab({ ok, err, qc }: any) {
  const [name, setName] = useState('')
  const { data, isLoading } = useQuery({
    queryKey: ['platform-name'],
    queryFn: () => api.get('/admin/platform/name').then(r => r.data),
  })
  const mut = useMutation({
    mutationFn: () => api.put('/admin/platform/name', { name }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['platform-name'] }); ok('Platform name updated') },
    onError: err,
  })
  const current = data?.data?.name || ''
  return (
    <Paper sx={{ p: 3 }}>
      <Typography variant="h6" gutterBottom>Platform Name</Typography>
      <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
        This name appears in the app header, emails, and notifications.
      </Typography>
      {isLoading ? <CircularProgress /> : (
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={4}>
            <Card variant="outlined" sx={{ p: 2, textAlign: 'center' }}>
              <Typography variant="caption" color="textSecondary">Current Name</Typography>
              <Typography variant="h5" fontWeight="bold">{current}</Typography>
            </Card>
          </Grid>
          <Grid item xs={12} md={5}>
            <TextField fullWidth label="New Platform Name" value={name}
              onChange={e => setName(e.target.value)} placeholder={current} />
          </Grid>
          <Grid item xs={12} md={3}>
            <Button fullWidth variant="contained" startIcon={<Save size={16} />}
              disabled={!name.trim() || mut.isPending} onClick={() => mut.mutate()}>
              {mut.isPending ? <CircularProgress size={20} /> : 'Save'}
            </Button>
          </Grid>
        </Grid>
      )}
    </Paper>
  )
}

// ─── 2. Announcements ────────────────────────────────────────────────────────
function AnnouncementsTab({ ok, err, qc }: any) {
  const [dialog, setDialog] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [form, setForm] = useState({ title: '', content: '', type: 'text', mediaUrl: '', icon: '', color: '#1976d2', targetUrl: '', isActive: true })
  const [design, setDesign] = useState({ backgroundColor: '#ffffff', textColor: '#212121', accentColor: '#1976d2', icon: '📢', layout: 'card', showBanner: true })

  const { data, isLoading } = useQuery({
    queryKey: ['announcements-admin'],
    queryFn: () => api.get('/admin/announcements').then(r => r.data),
  })

  const createMut = useMutation({
    mutationFn: () => editing
      ? api.put(`/admin/announcements/${editing._id}`, form)
      : api.post('/admin/announcements', form),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['announcements-admin'] }); ok(editing ? 'Updated' : 'Created'); setDialog(false); setEditing(null) },
    onError: err,
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/announcements/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['announcements-admin'] }); ok('Deleted') },
    onError: err,
  })

  const designMut = useMutation({
    mutationFn: () => api.put('/admin/announcements/design', design),
    onSuccess: () => ok('Design saved'),
    onError: err,
  })

  const openEdit = (a: any) => {
    setEditing(a)
    setForm({ title: a.title, content: a.content, type: a.type, mediaUrl: a.mediaUrl || '', icon: a.icon || '', color: a.color || '#1976d2', targetUrl: a.targetUrl || '', isActive: a.is_active })
    setDialog(true)
  }

  const announcements = data?.data?.announcements || []

  return (
    <Box>
      {/* Design Controls */}
      <Paper sx={{ p: 3, mb: 3 }}>
        <Typography variant="h6" gutterBottom>Announcement Page Design</Typography>
        <Grid container spacing={2}>
          {[
            { label: 'Background Color', key: 'backgroundColor', type: 'color' },
            { label: 'Text Color', key: 'textColor', type: 'color' },
            { label: 'Accent Color', key: 'accentColor', type: 'color' },
            { label: 'Page Icon (emoji)', key: 'icon', type: 'text' },
            { label: 'Layout', key: 'layout', type: 'select', options: ['card', 'list', 'banner'] },
          ].map(f => (
            <Grid item xs={12} sm={6} md={4} key={f.key}>
              {f.type === 'select' ? (
                <FormControl fullWidth size="small">
                  <InputLabel>{f.label}</InputLabel>
                  <Select value={(design as any)[f.key]} onChange={e => setDesign(d => ({ ...d, [f.key]: e.target.value }))} label={f.label}>
                    {f.options!.map(o => <MenuItem key={o} value={o}>{o}</MenuItem>)}
                  </Select>
                </FormControl>
              ) : (
                <TextField fullWidth size="small" label={f.label} type={f.type}
                  value={(design as any)[f.key]} onChange={e => setDesign(d => ({ ...d, [f.key]: e.target.value }))} />
              )}
            </Grid>
          ))}
          <Grid item xs={12} sm={6} md={4}>
            <FormControlLabel control={<Switch checked={design.showBanner} onChange={e => setDesign(d => ({ ...d, showBanner: e.target.checked }))} />} label="Show Banner" />
          </Grid>
          <Grid item xs={12}>
            <Button variant="contained" startIcon={<Palette size={16} />} disabled={designMut.isPending} onClick={() => designMut.mutate()}>
              Save Design
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Announcements List */}
      <Paper sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6">Announcements</Typography>
          <Button variant="contained" startIcon={<Plus size={16} />} onClick={() => { setEditing(null); setForm({ title: '', content: '', type: 'text', mediaUrl: '', icon: '', color: '#1976d2', targetUrl: '', isActive: true }); setDialog(true) }}>
            Add
          </Button>
        </Box>
        {isLoading ? <CircularProgress /> : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Title</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Color</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {announcements.map((a: any) => (
                  <TableRow key={a._id} hover>
                    <TableCell>{a.icon} {a.title}</TableCell>
                    <TableCell><Chip label={a.type} size="small" /></TableCell>
                    <TableCell><Box sx={{ width: 24, height: 24, borderRadius: 1, bgcolor: a.color, border: '1px solid #ccc' }} /></TableCell>
                    <TableCell><Chip label={a.is_active ? 'Active' : 'Hidden'} color={a.is_active ? 'success' : 'default'} size="small" /></TableCell>
                    <TableCell>
                      <IconButton size="small" onClick={() => openEdit(a)}><Edit size={14} /></IconButton>
                      <IconButton size="small" color="error" onClick={() => deleteMut.mutate(a._id)}><Trash2 size={14} /></IconButton>
                    </TableCell>
                  </TableRow>
                ))}
                {!announcements.length && <TableRow><TableCell colSpan={5} align="center">No announcements</TableCell></TableRow>}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* Create/Edit Dialog */}
      <Dialog open={dialog} onClose={() => setDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editing ? 'Edit Announcement' : 'New Announcement'}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField label="Title" fullWidth value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            <TextField label="Content" fullWidth multiline rows={3} value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} />
            <FormControl fullWidth size="small">
              <InputLabel>Type</InputLabel>
              <Select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} label="Type">
                <MenuItem value="text">Text</MenuItem>
                <MenuItem value="image">Image</MenuItem>
                <MenuItem value="video">Video</MenuItem>
                <MenuItem value="advert">Advertisement</MenuItem>
              </Select>
            </FormControl>
            {(form.type === 'image' || form.type === 'video' || form.type === 'advert') && (
              <TextField label="Media URL (image/video link)" fullWidth value={form.mediaUrl} onChange={e => setForm(f => ({ ...f, mediaUrl: e.target.value }))} />
            )}
            <TextField label="Icon (emoji)" fullWidth value={form.icon} onChange={e => setForm(f => ({ ...f, icon: e.target.value }))} placeholder="📢" />
            <TextField label="Card Color" type="color" fullWidth value={form.color} onChange={e => setForm(f => ({ ...f, color: e.target.value }))} />
            <TextField label="Target URL (optional)" fullWidth value={form.targetUrl} onChange={e => setForm(f => ({ ...f, targetUrl: e.target.value }))} />
            <FormControlLabel control={<Switch checked={form.isActive} onChange={e => setForm(f => ({ ...f, isActive: e.target.checked }))} />} label="Active" />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialog(false)}>Cancel</Button>
          <Button variant="contained" disabled={!form.title || !form.content || createMut.isPending} onClick={() => createMut.mutate()}>
            {createMut.isPending ? <CircularProgress size={20} /> : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

// ─── 3. Lock & Earning Mode ──────────────────────────────────────────────────
function LockEarningTab({ ok, err, qc }: any) {
  const [lockReason, setLockReason] = useState('')
  const [earningMode, setEarningMode] = useState('automatic')

  const { data: lockData } = useQuery({
    queryKey: ['global-lock'],
    queryFn: () => api.get('/admin/platform/lock').then(r => r.data),
  })

  const { data: modeData } = useQuery({
    queryKey: ['earning-mode'],
    queryFn: () => api.get('/admin/platform/earning-mode').then(r => r.data),
    onSuccess: (d: any) => setEarningMode(d?.data?.mode || 'automatic'),
  } as any)

  const lockMut = useMutation({
    mutationFn: (enabled: boolean) => api.post('/admin/platform/lock', { enabled, reason: lockReason }),
    onSuccess: (_, enabled) => { qc.invalidateQueries({ queryKey: ['global-lock'] }); ok(`All accounts ${enabled ? 'locked' : 'unlocked'}`) },
    onError: err,
  })

  const modeMut = useMutation({
    mutationFn: () => api.put('/admin/platform/earning-mode', { mode: earningMode }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['earning-mode'] }); ok(`Earning mode set to ${earningMode}`) },
    onError: err,
  })

  const isLocked = lockData?.data?.locked || false

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Global Lock */}
      <Paper sx={{ p: 3, border: isLocked ? '2px solid #f44336' : '1px solid #e0e0e0' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          {isLocked ? <Lock size={24} color="red" /> : <Unlock size={24} color="green" />}
          <Typography variant="h6">General Account Lock</Typography>
          <Chip label={isLocked ? '🔒 ALL ACCOUNTS LOCKED' : '✅ ACCOUNTS ACTIVE'} color={isLocked ? 'error' : 'success'} />
        </Box>
        <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
          When locked, ALL users will be unable to deposit, withdraw, or invest. Use for emergencies only.
        </Typography>
        {isLocked && lockData?.data?.reason && (
          <Alert severity="error" sx={{ mb: 2 }}>Lock reason: {lockData.data.reason}</Alert>
        )}
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} md={6}>
            <TextField fullWidth label="Lock Reason" value={lockReason} onChange={e => setLockReason(e.target.value)}
              placeholder="e.g. System maintenance, security audit..." />
          </Grid>
          <Grid item xs={6} md={3}>
            <Button fullWidth variant="contained" color="error" startIcon={<Lock size={16} />}
              disabled={lockMut.isPending || isLocked} onClick={() => lockMut.mutate(true)}>
              Lock All
            </Button>
          </Grid>
          <Grid item xs={6} md={3}>
            <Button fullWidth variant="contained" color="success" startIcon={<Unlock size={16} />}
              disabled={lockMut.isPending || !isLocked} onClick={() => lockMut.mutate(false)}>
              Unlock All
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* Earning Mode */}
      <Paper sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
          <Zap size={24} />
          <Typography variant="h6">Earning Mode</Typography>
        </Box>
        <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
          <strong>Automatic:</strong> ROI is credited to users daily by the cron job without any action needed.<br />
          <strong>Manual:</strong> ROI is paused — admin must manually trigger payouts from the Automation page.
        </Typography>
        <RadioGroup value={earningMode} onChange={e => setEarningMode(e.target.value)} row>
          <FormControlLabel value="automatic" control={<Radio color="success" />} label="🤖 Automatic (recommended)" />
          <FormControlLabel value="manual" control={<Radio color="warning" />} label="✋ Manual (admin triggers payouts)" />
        </RadioGroup>
        <Button sx={{ mt: 2 }} variant="contained" startIcon={<Save size={16} />}
          disabled={modeMut.isPending} onClick={() => modeMut.mutate()}>
          {modeMut.isPending ? <CircularProgress size={20} /> : 'Save Mode'}
        </Button>
      </Paper>
    </Box>
  )
}

// ─── 4. Bonuses & VIP ────────────────────────────────────────────────────────
function BonusVIPTab({ ok, err, qc }: any) {
  const [referral, setReferral] = useState({ rate: 5, enabled: true, min_deposit: 0, bonus_on_signup: 0 })
  const [vipDialog, setVipDialog] = useState(false)
  const [vipForm, setVipForm] = useState({ level: 1, name: '', min_investment: 0, daily_bonus_bonus: 0, withdrawal_limit: 0, badge_color: '#FFD700', badge_icon: '⭐', perks: '' })

  const { data, isLoading } = useQuery({
    queryKey: ['bonuses'],
    queryFn: () => api.get('/admin/bonuses').then(r => r.data),
    onSuccess: (d: any) => { if (d?.data?.referral) setReferral(d.data.referral) },
  } as any)

  const refMut = useMutation({
    mutationFn: () => api.put('/admin/bonuses/referral', referral),
    onSuccess: () => ok('Referral config saved'),
    onError: err,
  })

  const vipMut = useMutation({
    mutationFn: () => api.post('/admin/bonuses/vip', { ...vipForm, perks: vipForm.perks.split('\n').filter(Boolean) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['bonuses'] }); ok('VIP level saved'); setVipDialog(false) },
    onError: err,
  })

  const deleteVipMut = useMutation({
    mutationFn: (level: number) => api.delete(`/admin/bonuses/vip/${level}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['bonuses'] }); ok('VIP level deleted') },
    onError: err,
  })

  const vipLevels = (data as any)?.data?.vip_levels || []

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Referral Bonus */}
      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>Referral Bonus</Typography>
        <Grid container spacing={2}>
          <Grid item xs={12} md={3}>
            <TextField fullWidth label="Commission Rate (%)" type="number" value={referral.rate}
              onChange={e => setReferral(r => ({ ...r, rate: parseFloat(e.target.value) }))} />
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField fullWidth label="Min Deposit for Commission (€)" type="number" value={referral.min_deposit}
              onChange={e => setReferral(r => ({ ...r, min_deposit: parseFloat(e.target.value) }))} />
          </Grid>
          <Grid item xs={12} md={3}>
            <TextField fullWidth label="Signup Bonus (€)" type="number" value={referral.bonus_on_signup}
              onChange={e => setReferral(r => ({ ...r, bonus_on_signup: parseFloat(e.target.value) }))} />
          </Grid>
          <Grid item xs={12} md={3}>
            <FormControlLabel control={<Switch checked={referral.enabled} onChange={e => setReferral(r => ({ ...r, enabled: e.target.checked }))} />} label="Enabled" />
          </Grid>
          <Grid item xs={12}>
            <Button variant="contained" startIcon={<Save size={16} />} disabled={refMut.isPending} onClick={() => refMut.mutate()}>
              Save Referral Config
            </Button>
          </Grid>
        </Grid>
      </Paper>

      {/* VIP Levels */}
      <Paper sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6">VIP Levels & Bonuses</Typography>
          <Button variant="contained" startIcon={<Plus size={16} />} onClick={() => { setVipForm({ level: vipLevels.length + 1, name: '', min_investment: 0, daily_bonus_bonus: 0, withdrawal_limit: 0, badge_color: '#FFD700', badge_icon: '⭐', perks: '' }); setVipDialog(true) }}>
            Add Level
          </Button>
        </Box>
        {isLoading ? <CircularProgress /> : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Level</TableCell>
                  <TableCell>Name</TableCell>
                  <TableCell>Min Investment</TableCell>
                  <TableCell>Daily Bonus +%</TableCell>
                  <TableCell>Badge</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {vipLevels.map((v: any) => (
                  <TableRow key={v.level} hover>
                    <TableCell>Level {v.level}</TableCell>
                    <TableCell>{v.name}</TableCell>
                    <TableCell>€{v.min_investment?.toLocaleString()}</TableCell>
                    <TableCell>+{v.daily_bonus_bonus}%</TableCell>
                    <TableCell><span style={{ fontSize: 20 }}>{v.badge_icon}</span> <Chip label={v.name} size="small" sx={{ bgcolor: v.badge_color, color: '#fff' }} /></TableCell>
                    <TableCell>
                      <IconButton size="small" onClick={() => { setVipForm({ ...v, perks: (v.perks || []).join('\n') }); setVipDialog(true) }}><Edit size={14} /></IconButton>
                      <IconButton size="small" color="error" onClick={() => deleteVipMut.mutate(v.level)}><Trash2 size={14} /></IconButton>
                    </TableCell>
                  </TableRow>
                ))}
                {!vipLevels.length && <TableRow><TableCell colSpan={6} align="center">No VIP levels yet</TableCell></TableRow>}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      <Dialog open={vipDialog} onClose={() => setVipDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>VIP Level</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField label="Level Number" type="number" fullWidth value={vipForm.level} onChange={e => setVipForm(f => ({ ...f, level: parseInt(e.target.value) }))} />
            <TextField label="Level Name (e.g. Gold, Diamond)" fullWidth value={vipForm.name} onChange={e => setVipForm(f => ({ ...f, name: e.target.value }))} />
            <TextField label="Min Total Investment (€)" type="number" fullWidth value={vipForm.min_investment} onChange={e => setVipForm(f => ({ ...f, min_investment: parseFloat(e.target.value) }))} />
            <TextField label="Daily Bonus % (added on top of plan ROI)" type="number" fullWidth value={vipForm.daily_bonus_bonus} onChange={e => setVipForm(f => ({ ...f, daily_bonus_bonus: parseFloat(e.target.value) }))} helperText="e.g. 0.5 means +0.5% extra daily" />
            <TextField label="Max Withdrawal Limit (€, 0 = unlimited)" type="number" fullWidth value={vipForm.withdrawal_limit} onChange={e => setVipForm(f => ({ ...f, withdrawal_limit: parseFloat(e.target.value) }))} />
            <TextField label="Badge Icon (emoji)" fullWidth value={vipForm.badge_icon} onChange={e => setVipForm(f => ({ ...f, badge_icon: e.target.value }))} />
            <TextField label="Badge Color" type="color" fullWidth value={vipForm.badge_color} onChange={e => setVipForm(f => ({ ...f, badge_color: e.target.value }))} />
            <TextField label="Perks (one per line)" fullWidth multiline rows={3} value={vipForm.perks} onChange={e => setVipForm(f => ({ ...f, perks: e.target.value }))} placeholder="Priority support&#10;Higher withdrawal limits&#10;Exclusive plans" />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setVipDialog(false)}>Cancel</Button>
          <Button variant="contained" disabled={!vipForm.name || vipMut.isPending} onClick={() => vipMut.mutate()}>
            {vipMut.isPending ? <CircularProgress size={20} /> : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

// ─── 5. Theme ────────────────────────────────────────────────────────────────
function ThemeTab({ ok, err, qc }: any) {
  const [theme, setTheme] = useState({
    primaryColor: '#1976d2', secondaryColor: '#dc004e', backgroundColor: '#f5f5f5',
    textColor: '#212121', logoUrl: '', faviconUrl: '', fontFamily: 'Roboto', borderRadius: 8, darkMode: false,
  })

  useQuery({
    queryKey: ['frontend-theme'],
    queryFn: () => api.get('/admin/theme').then(r => r.data),
    onSuccess: (d: any) => { if (d?.data?.theme) setTheme(t => ({ ...t, ...d.data.theme })) },
  } as any)

  const mut = useMutation({
    mutationFn: () => api.put('/admin/theme', theme),
    onSuccess: () => ok('Theme saved'),
    onError: err,
  })

  const fields = [
    { label: 'Primary Color', key: 'primaryColor', type: 'color' },
    { label: 'Secondary Color', key: 'secondaryColor', type: 'color' },
    { label: 'Background Color', key: 'backgroundColor', type: 'color' },
    { label: 'Text Color', key: 'textColor', type: 'color' },
    { label: 'Logo URL', key: 'logoUrl', type: 'text' },
    { label: 'Favicon URL', key: 'faviconUrl', type: 'text' },
    { label: 'Font Family', key: 'fontFamily', type: 'text' },
    { label: 'Border Radius (px)', key: 'borderRadius', type: 'number' },
  ]

  return (
    <Paper sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 3 }}>
        <Palette size={24} />
        <Typography variant="h6">Frontend Design & Theme</Typography>
      </Box>
      <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
        These settings control the colors, fonts, logo, and overall look of the user-facing app.
      </Typography>

      {/* Live Preview */}
      <Paper variant="outlined" sx={{ p: 2, mb: 3, bgcolor: theme.backgroundColor }}>
        <Typography variant="caption" color="textSecondary">Live Preview</Typography>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 1 }}>
          <Box sx={{ width: 40, height: 40, borderRadius: `${theme.borderRadius}px`, bgcolor: theme.primaryColor, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 18 }}>A</Box>
          <Box>
            <Typography sx={{ color: theme.textColor, fontFamily: theme.fontFamily, fontWeight: 'bold' }}>Platform Name</Typography>
            <Typography sx={{ color: theme.secondaryColor, fontFamily: theme.fontFamily, fontSize: 12 }}>Secondary text</Typography>
          </Box>
          <Button size="small" sx={{ bgcolor: theme.primaryColor, color: '#fff', borderRadius: `${theme.borderRadius}px`, '&:hover': { bgcolor: theme.primaryColor } }}>Button</Button>
        </Box>
      </Paper>

      <Grid container spacing={2}>
        {fields.map(f => (
          <Grid item xs={12} sm={6} md={4} key={f.key}>
            <TextField fullWidth size="small" label={f.label} type={f.type}
              value={(theme as any)[f.key]} onChange={e => setTheme(t => ({ ...t, [f.key]: f.type === 'number' ? parseInt(e.target.value) : e.target.value }))} />
          </Grid>
        ))}
        <Grid item xs={12} sm={6} md={4}>
          <FormControlLabel control={<Switch checked={theme.darkMode} onChange={e => setTheme(t => ({ ...t, darkMode: e.target.checked }))} />} label="Dark Mode Default" />
        </Grid>
        <Grid item xs={12}>
          <Button variant="contained" startIcon={<Save size={16} />} disabled={mut.isPending} onClick={() => mut.mutate()}>
            {mut.isPending ? <CircularProgress size={20} /> : 'Save Theme'}
          </Button>
        </Grid>
      </Grid>
    </Paper>
  )
}

// ─── 6. Gift Codes ───────────────────────────────────────────────────────────
function GiftCodesTab({ ok, err, qc }: any) {
  const [dialog, setDialog] = useState<'create' | 'generate' | null>(null)
  const [form, setForm] = useState({ code: '', amount: '', max_uses: 1, expires_at: '', description: '' })
  const [genForm, setGenForm] = useState({ amount: '', count: 1, max_uses: 1, expires_at: '' })
  const [planDialog, setPlanDialog] = useState(false)
  const [planId, setPlanId] = useState('')
  const [planImageUrl, setPlanImageUrl] = useState('')
  const [planCardColor, setPlanCardColor] = useState('#1976d2')
  const [planCardIcon, setPlanCardIcon] = useState('📈')

  const { data, isLoading } = useQuery({
    queryKey: ['gift-codes-admin'],
    queryFn: () => api.get('/admin/gift-codes').then(r => r.data),
    refetchInterval: 30000,
  })

  const { data: plansData } = useQuery({
    queryKey: ['plans-list'],
    queryFn: () => api.get('/plans').then(r => r.data),
  })

  const createMut = useMutation({
    mutationFn: () => api.post('/admin/gift-codes', { ...form, amount: parseFloat(form.amount) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['gift-codes-admin'] }); ok('Gift code created'); setDialog(null) },
    onError: err,
  })

  const generateMut = useMutation({
    mutationFn: () => api.post('/admin/gift-codes/generate', { ...genForm, amount: parseFloat(genForm.amount) }),
    onSuccess: (res: any) => { qc.invalidateQueries({ queryKey: ['gift-codes-admin'] }); ok(`Generated: ${res.data?.data?.codes?.join(', ')}`); setDialog(null) },
    onError: err,
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/gift-codes/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['gift-codes-admin'] }); ok('Deleted') },
    onError: err,
  })

  const toggleMut = useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) => api.put(`/admin/gift-codes/${id}`, { is_active }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['gift-codes-admin'] }); ok('Updated') },
    onError: err,
  })

  const planImageMut = useMutation({
    mutationFn: () => api.put(`/admin/plans/${planId}/image`, { imageUrl: planImageUrl, cardColor: planCardColor, cardIcon: planCardIcon }),
    onSuccess: () => { ok('Plan image updated'); setPlanDialog(false) },
    onError: err,
  })

  const codes = data?.data?.codes || []
  const plans = plansData?.data || []

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Plan Card Images — item 11 */}
      <Paper sx={{ p: 3 }}>
        <Typography variant="h6" gutterBottom>Plan / Product Card Images</Typography>
        <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
          Set the image, color, and icon for each investment plan card shown to users.
        </Typography>
        <Button variant="outlined" startIcon={<Edit size={16} />} onClick={() => setPlanDialog(true)}>
          Edit Plan Card Appearance
        </Button>
      </Paper>

      {/* Gift Codes */}
      <Paper sx={{ p: 3 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6">Gift Codes</Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Button variant="outlined" startIcon={<Zap size={16} />} onClick={() => setDialog('generate')}>Auto-Generate</Button>
            <Button variant="contained" startIcon={<Plus size={16} />} onClick={() => setDialog('create')}>Create Code</Button>
          </Box>
        </Box>
        {isLoading ? <CircularProgress /> : (
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Code</TableCell>
                  <TableCell align="right">Amount</TableCell>
                  <TableCell>Uses</TableCell>
                  <TableCell>Expires</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {codes.map((c: any) => (
                  <TableRow key={c._id} hover>
                    <TableCell><Typography fontFamily="monospace" fontWeight="bold">{c.code}</Typography></TableCell>
                    <TableCell align="right">€{c.amount}</TableCell>
                    <TableCell>{c.times_used}/{c.max_uses}</TableCell>
                    <TableCell>{c.expires_at ? new Date(c.expires_at).toLocaleDateString() : 'Never'}</TableCell>
                    <TableCell>
                      <Switch size="small" checked={c.is_active} onChange={e => toggleMut.mutate({ id: c._id, is_active: e.target.checked })} />
                    </TableCell>
                    <TableCell>
                      <IconButton size="small" color="error" onClick={() => deleteMut.mutate(c._id)}><Trash2 size={14} /></IconButton>
                    </TableCell>
                  </TableRow>
                ))}
                {!codes.length && <TableRow><TableCell colSpan={6} align="center">No gift codes</TableCell></TableRow>}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </Paper>

      {/* Create Dialog */}
      <Dialog open={dialog === 'create'} onClose={() => setDialog(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Create Gift Code</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField label="Code (e.g. SUMMER50)" fullWidth value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} />
            <TextField label="Amount (€)" type="number" fullWidth value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
            <TextField label="Max Uses" type="number" fullWidth value={form.max_uses} onChange={e => setForm(f => ({ ...f, max_uses: parseInt(e.target.value) }))} />
            <TextField label="Expires At" type="date" fullWidth value={form.expires_at} onChange={e => setForm(f => ({ ...f, expires_at: e.target.value }))} InputLabelProps={{ shrink: true }} />
            <TextField label="Description" fullWidth value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialog(null)}>Cancel</Button>
          <Button variant="contained" disabled={!form.code || !form.amount || createMut.isPending} onClick={() => createMut.mutate()}>
            {createMut.isPending ? <CircularProgress size={20} /> : 'Create'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Generate Dialog */}
      <Dialog open={dialog === 'generate'} onClose={() => setDialog(null)} maxWidth="xs" fullWidth>
        <DialogTitle>Auto-Generate Gift Codes</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField label="Amount per code (€)" type="number" fullWidth value={genForm.amount} onChange={e => setGenForm(f => ({ ...f, amount: e.target.value }))} />
            <TextField label="How many codes?" type="number" fullWidth value={genForm.count} onChange={e => setGenForm(f => ({ ...f, count: parseInt(e.target.value) }))} />
            <TextField label="Max Uses per code" type="number" fullWidth value={genForm.max_uses} onChange={e => setGenForm(f => ({ ...f, max_uses: parseInt(e.target.value) }))} />
            <TextField label="Expires At" type="date" fullWidth value={genForm.expires_at} onChange={e => setGenForm(f => ({ ...f, expires_at: e.target.value }))} InputLabelProps={{ shrink: true }} />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialog(null)}>Cancel</Button>
          <Button variant="contained" disabled={!genForm.amount || generateMut.isPending} onClick={() => generateMut.mutate()}>
            {generateMut.isPending ? <CircularProgress size={20} /> : 'Generate'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Plan Image Dialog */}
      <Dialog open={planDialog} onClose={() => setPlanDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Edit Plan Card Appearance</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Select Plan</InputLabel>
              <Select value={planId} onChange={e => setPlanId(e.target.value)} label="Select Plan">
                {plans.map((p: any) => <MenuItem key={p._id} value={p._id}>{p.name}</MenuItem>)}
              </Select>
            </FormControl>
            <TextField label="Image URL" fullWidth value={planImageUrl} onChange={e => setPlanImageUrl(e.target.value)} placeholder="https://..." />
            <TextField label="Card Color" type="color" fullWidth value={planCardColor} onChange={e => setPlanCardColor(e.target.value)} />
            <TextField label="Card Icon (emoji)" fullWidth value={planCardIcon} onChange={e => setPlanCardIcon(e.target.value)} placeholder="📈" />
            {/* Preview */}
            {planId && (
              <Card sx={{ bgcolor: planCardColor, color: '#fff', p: 2, borderRadius: 2 }}>
                <Typography variant="h4">{planCardIcon}</Typography>
                <Typography variant="h6">{plans.find((p: any) => p._id === planId)?.name}</Typography>
                {planImageUrl && <Box component="img" src={planImageUrl} sx={{ width: '100%', borderRadius: 1, mt: 1 }} />}
              </Card>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPlanDialog(false)}>Cancel</Button>
          <Button variant="contained" disabled={!planId || planImageMut.isPending} onClick={() => planImageMut.mutate()}>
            {planImageMut.isPending ? <CircularProgress size={20} /> : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}

// ─── 7. Banks ────────────────────────────────────────────────────────────────
function BanksTab({ ok, err, qc }: any) {
  const [dialog, setDialog] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [form, setForm] = useState({ bank_name: '', account_name: '', account_number: '', routing_number: '', swift_code: '', currency: 'NGN', is_primary: false, instructions: '' })

  const { data, isLoading } = useQuery({
    queryKey: ['banks-admin'],
    queryFn: () => api.get('/admin/banks').then(r => r.data),
  })

  const saveMut = useMutation({
    mutationFn: () => editing
      ? api.put(`/admin/banks/${editing._id}`, form)
      : api.post('/admin/banks', form),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['banks-admin'] }); ok(editing ? 'Bank updated' : 'Bank added'); setDialog(false); setEditing(null) },
    onError: err,
  })

  const deleteMut = useMutation({
    mutationFn: (id: string) => api.delete(`/admin/banks/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['banks-admin'] }); ok('Bank deleted') },
    onError: err,
  })

  const openEdit = (b: any) => {
    setEditing(b)
    setForm({ bank_name: b.bank_name, account_name: b.account_name, account_number: b.account_number, routing_number: b.routing_number || '', swift_code: b.swift_code || '', currency: b.currency || 'NGN', is_primary: b.is_primary, instructions: b.instructions || '' })
    setDialog(true)
  }

  const banks = data?.data?.banks || []

  return (
    <Paper sx={{ p: 3 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <Building2 size={24} />
          <Typography variant="h6">Bank Details</Typography>
        </Box>
        <Button variant="contained" startIcon={<Plus size={16} />} onClick={() => { setEditing(null); setForm({ bank_name: '', account_name: '', account_number: '', routing_number: '', swift_code: '', currency: 'NGN', is_primary: false, instructions: '' }); setDialog(true) }}>
          Add Bank
        </Button>
      </Box>
      <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
        These bank details are shown to users when they choose bank transfer as deposit method.
      </Typography>
      {isLoading ? <CircularProgress /> : (
        <Grid container spacing={2}>
          {banks.map((b: any) => (
            <Grid item xs={12} md={6} key={b._id}>
              <Card variant="outlined" sx={{ p: 2, border: b.is_primary ? '2px solid #1976d2' : undefined }}>
                {b.is_primary && <Chip label="Primary" color="primary" size="small" sx={{ mb: 1 }} />}
                <Typography variant="h6">{b.bank_name}</Typography>
                <Typography variant="body2" color="textSecondary">Account Name: <strong>{b.account_name}</strong></Typography>
                <Typography variant="body2" color="textSecondary">Account Number: <strong>{b.account_number}</strong></Typography>
                {b.swift_code && <Typography variant="body2" color="textSecondary">SWIFT: {b.swift_code}</Typography>}
                <Typography variant="body2" color="textSecondary">Currency: {b.currency}</Typography>
                {b.instructions && <Typography variant="caption" color="textSecondary">{b.instructions}</Typography>}
                <Box sx={{ display: 'flex', gap: 1, mt: 1 }}>
                  <Button size="small" startIcon={<Edit size={14} />} onClick={() => openEdit(b)}>Edit</Button>
                  <Button size="small" color="error" startIcon={<Trash2 size={14} />} onClick={() => deleteMut.mutate(b._id)}>Delete</Button>
                </Box>
              </Card>
            </Grid>
          ))}
          {!banks.length && <Grid item xs={12}><Alert severity="info">No bank details added yet.</Alert></Grid>}
        </Grid>
      )}

      <Dialog open={dialog} onClose={() => setDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{editing ? 'Edit Bank' : 'Add Bank'}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField label="Bank Name" fullWidth value={form.bank_name} onChange={e => setForm(f => ({ ...f, bank_name: e.target.value }))} />
            <TextField label="Account Name" fullWidth value={form.account_name} onChange={e => setForm(f => ({ ...f, account_name: e.target.value }))} />
            <TextField label="Account Number" fullWidth value={form.account_number} onChange={e => setForm(f => ({ ...f, account_number: e.target.value }))} />
            <TextField label="Routing Number (optional)" fullWidth value={form.routing_number} onChange={e => setForm(f => ({ ...f, routing_number: e.target.value }))} />
            <TextField label="SWIFT/BIC Code (optional)" fullWidth value={form.swift_code} onChange={e => setForm(f => ({ ...f, swift_code: e.target.value }))} />
            <FormControl fullWidth size="small">
              <InputLabel>Currency</InputLabel>
              <Select value={form.currency} onChange={e => setForm(f => ({ ...f, currency: e.target.value }))} label="Currency">
                <MenuItem value="NGN">NGN (₦)</MenuItem>
                <MenuItem value="EUR">EUR (€)</MenuItem>
                <MenuItem value="USD">USD ($)</MenuItem>
                <MenuItem value="GBP">GBP (£)</MenuItem>
              </Select>
            </FormControl>
            <TextField label="Transfer Instructions (optional)" fullWidth multiline rows={2} value={form.instructions} onChange={e => setForm(f => ({ ...f, instructions: e.target.value }))} />
            <FormControlLabel control={<Switch checked={form.is_primary} onChange={e => setForm(f => ({ ...f, is_primary: e.target.checked }))} />} label="Set as Primary Bank" />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialog(false)}>Cancel</Button>
          <Button variant="contained" disabled={!form.bank_name || !form.account_name || !form.account_number || saveMut.isPending} onClick={() => saveMut.mutate()}>
            {saveMut.isPending ? <CircularProgress size={20} /> : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  )
}

// ─── 8. Broadcast ────────────────────────────────────────────────────────────
function BroadcastTab({ ok, err, qc }: any) {
  const [mode, setMode] = useState<'notification' | 'gift' | 'single'>('notification')
  const [form, setForm] = useState({ title: '', message: '', targetRole: '', type: 'broadcast' })
  const [giftForm, setGiftForm] = useState({ amount: '', message: '', targetRole: '' })
  const [singleForm, setSingleForm] = useState({ userId: '', title: '', message: '', code: '', amount: '', sendType: 'notification' as 'notification' | 'gift' })

  const broadcastMut = useMutation({
    mutationFn: () => api.post('/admin/send/broadcast', form),
    onSuccess: (res: any) => ok(`Sent to ${res.data?.data?.count || 0} users`),
    onError: err,
  })

  const broadcastGiftMut = useMutation({
    mutationFn: () => api.post('/admin/send/broadcast-gift', giftForm),
    onSuccess: (res: any) => ok(`Gift codes sent to ${res.data?.data?.count || 0} users`),
    onError: err,
  })

  const singleNotifMut = useMutation({
    mutationFn: () => api.post('/admin/send/notification', { userId: singleForm.userId, title: singleForm.title, message: singleForm.message }),
    onSuccess: () => ok('Notification sent'),
    onError: err,
  })

  const singleGiftMut = useMutation({
    mutationFn: () => api.post('/admin/send/gift-code', { userId: singleForm.userId, code: singleForm.code || undefined, amount: singleForm.amount ? parseFloat(singleForm.amount) : undefined, message: singleForm.message }),
    onSuccess: (res: any) => ok(`Gift code sent: ${res.data?.data?.code}`),
    onError: err,
  })

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Mode Selector */}
      <Paper sx={{ p: 2 }}>
        <RadioGroup row value={mode} onChange={e => setMode(e.target.value as any)}>
          <FormControlLabel value="notification" control={<Radio />} label="📢 Broadcast Notification to All" />
          <FormControlLabel value="gift" control={<Radio />} label="🎁 Send Gift Codes to All" />
          <FormControlLabel value="single" control={<Radio />} label="👤 Send to Specific User" />
        </RadioGroup>
      </Paper>

      {/* Broadcast Notification */}
      {mode === 'notification' && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>📢 Broadcast to All Users</Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <TextField fullWidth label="Title" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            </Grid>
            <Grid item xs={12} md={6}>
              <FormControl fullWidth size="small">
                <InputLabel>Target (optional)</InputLabel>
                <Select value={form.targetRole} onChange={e => setForm(f => ({ ...f, targetRole: e.target.value }))} label="Target (optional)">
                  <MenuItem value="">All Users</MenuItem>
                  <MenuItem value="user">Regular Users Only</MenuItem>
                  <MenuItem value="admin">Admins Only</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth multiline rows={4} label="Message" value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))} />
            </Grid>
            <Grid item xs={12}>
              <Button variant="contained" startIcon={<Send size={16} />}
                disabled={!form.title || !form.message || broadcastMut.isPending}
                onClick={() => broadcastMut.mutate()}>
                {broadcastMut.isPending ? <CircularProgress size={20} /> : 'Send to All Users'}
              </Button>
            </Grid>
          </Grid>
        </Paper>
      )}

      {/* Broadcast Gift Codes */}
      {mode === 'gift' && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>🎁 Send Gift Codes to All Users</Typography>
          <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
            A unique gift code will be generated and sent to each user.
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} md={4}>
              <TextField fullWidth label="Amount per code (€)" type="number" value={giftForm.amount} onChange={e => setGiftForm(f => ({ ...f, amount: e.target.value }))} />
            </Grid>
            <Grid item xs={12} md={4}>
              <FormControl fullWidth size="small">
                <InputLabel>Target (optional)</InputLabel>
                <Select value={giftForm.targetRole} onChange={e => setGiftForm(f => ({ ...f, targetRole: e.target.value }))} label="Target (optional)">
                  <MenuItem value="">All Users</MenuItem>
                  <MenuItem value="user">Regular Users Only</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth label="Message (optional)" value={giftForm.message} onChange={e => setGiftForm(f => ({ ...f, message: e.target.value }))} placeholder="You received a special gift!" />
            </Grid>
            <Grid item xs={12}>
              <Button variant="contained" color="success" startIcon={<Gift size={16} />}
                disabled={!giftForm.amount || broadcastGiftMut.isPending}
                onClick={() => broadcastGiftMut.mutate()}>
                {broadcastGiftMut.isPending ? <CircularProgress size={20} /> : 'Send Gift Codes to All'}
              </Button>
            </Grid>
          </Grid>
        </Paper>
      )}

      {/* Single User */}
      {mode === 'single' && (
        <Paper sx={{ p: 3 }}>
          <Typography variant="h6" gutterBottom>👤 Send to Specific User</Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <TextField fullWidth label="User ID" value={singleForm.userId} onChange={e => setSingleForm(f => ({ ...f, userId: e.target.value }))} />
            </Grid>
            <Grid item xs={12} md={6}>
              <RadioGroup row value={singleForm.sendType} onChange={e => setSingleForm(f => ({ ...f, sendType: e.target.value as any }))}>
                <FormControlLabel value="notification" control={<Radio />} label="Notification" />
                <FormControlLabel value="gift" control={<Radio />} label="Gift Code" />
              </RadioGroup>
            </Grid>

            {singleForm.sendType === 'notification' && (
              <>
                <Grid item xs={12} md={6}>
                  <TextField fullWidth label="Title" value={singleForm.title} onChange={e => setSingleForm(f => ({ ...f, title: e.target.value }))} />
                </Grid>
                <Grid item xs={12}>
                  <TextField fullWidth multiline rows={3} label="Message" value={singleForm.message} onChange={e => setSingleForm(f => ({ ...f, message: e.target.value }))} />
                </Grid>
                <Grid item xs={12}>
                  <Button variant="contained" startIcon={<Send size={16} />}
                    disabled={!singleForm.userId || !singleForm.title || !singleForm.message || singleNotifMut.isPending}
                    onClick={() => singleNotifMut.mutate()}>
                    {singleNotifMut.isPending ? <CircularProgress size={20} /> : 'Send Notification'}
                  </Button>
                </Grid>
              </>
            )}

            {singleForm.sendType === 'gift' && (
              <>
                <Grid item xs={12} md={4}>
                  <TextField fullWidth label="Gift Code (or leave blank to auto-generate)" value={singleForm.code} onChange={e => setSingleForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} />
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField fullWidth label="Amount (€)" type="number" value={singleForm.amount} onChange={e => setSingleForm(f => ({ ...f, amount: e.target.value }))} />
                </Grid>
                <Grid item xs={12}>
                  <TextField fullWidth label="Message (optional)" value={singleForm.message} onChange={e => setSingleForm(f => ({ ...f, message: e.target.value }))} />
                </Grid>
                <Grid item xs={12}>
                  <Button variant="contained" color="success" startIcon={<Gift size={16} />}
                    disabled={!singleForm.userId || (!singleForm.code && !singleForm.amount) || singleGiftMut.isPending}
                    onClick={() => singleGiftMut.mutate()}>
                    {singleGiftMut.isPending ? <CircularProgress size={20} /> : 'Send Gift Code'}
                  </Button>
                </Grid>
              </>
            )}
          </Grid>
        </Paper>
      )}
    </Box>
  )
}
