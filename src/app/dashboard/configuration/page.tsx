
'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import {
  Box, Typography, Grid, Card, CardContent, Button, TextField, Switch,
  FormControlLabel, CircularProgress, Alert, Snackbar, Divider, Chip,
} from '@mui/material'
import { Save } from 'lucide-react'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'

const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1' })
api.interceptors.request.use(cfg => { const t = localStorage.getItem('admin_token'); if (t) cfg.headers.Authorization = `Bearer ${t}`; return cfg })

const CARD = { bgcolor: '#1a1d2e', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.06)', p: 3 }
const MUTED = 'rgba(255,255,255,0.45)'

export default function ConfigurationPage() {
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' })
  const qc = useQueryClient()

  const ok = (msg: string) => setSnackbar({ open: true, message: msg, severity: 'success' })
  const err = (e: any) => setSnackbar({ open: true, message: e?.response?.data?.message || 'Failed', severity: 'error' })

  // Platform name
  const { data: nameData } = useQuery({ queryKey: ['platform-name'], queryFn: () => api.get('/admin/platform/name').then(r => r.data) })
  const [platformName, setPlatformName] = useState('')
  const nameMut = useMutation({
    mutationFn: () => api.put('/admin/platform/name', { name: platformName }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['platform-name'] }); ok('Platform name updated') },
    onError: err,
  })

  // Earning mode
  const { data: modeData } = useQuery({ queryKey: ['earning-mode'], queryFn: () => api.get('/admin/platform/earning-mode').then(r => r.data) })
  const [earningMode, setEarningMode] = useState('automatic')
  const modeMut = useMutation({
    mutationFn: () => api.put('/admin/platform/earning-mode', { mode: earningMode }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['earning-mode'] }); ok(`Earning mode set to ${earningMode}`) },
    onError: err,
  })

  // Global lock
  const { data: lockData } = useQuery({ queryKey: ['global-lock'], queryFn: () => api.get('/admin/platform/lock').then(r => r.data) })
  const [lockReason, setLockReason] = useState('')
  const lockMut = useMutation({
    mutationFn: (enabled: boolean) => api.post('/admin/platform/lock', { enabled, reason: lockReason }),
    onSuccess: (_, enabled) => { qc.invalidateQueries({ queryKey: ['global-lock'] }); ok(`Accounts ${enabled ? 'locked' : 'unlocked'}`) },
    onError: err,
  })

  // Exchange rate
  const { data: rateData } = useQuery({ queryKey: ['exchange-rate'], queryFn: () => api.get('/admin/exchange-rate').then(r => r.data) })
  const [newRate, setNewRate] = useState('')
  const rateMut = useMutation({
    mutationFn: () => api.put('/admin/exchange-rate', { rate: parseFloat(newRate) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['exchange-rate'] }); ok('Exchange rate updated'); setNewRate('') },
    onError: err,
  })

  const isLocked = lockData?.data?.locked || false
  const currentMode = modeData?.data?.mode || earningMode
  const currentRate = rateData?.data?.rate || 1650
  const currentName = nameData?.data?.name || 'InvestPro'

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ p: 3 }}>
          <Typography variant="h4" sx={{ color: '#fff', fontWeight: 700, mb: 3 }}>Platform Configuration</Typography>

          <Grid container spacing={3}>
            {/* Platform Name */}
            <Grid item xs={12} md={6}>
              <Box sx={CARD}>
                <Typography sx={{ color: '#fff', fontWeight: 600, mb: 0.5 }}>Platform Name</Typography>
                <Typography sx={{ color: MUTED, fontSize: 13, mb: 2 }}>Current: <strong style={{ color: '#fff' }}>{currentName}</strong></Typography>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <TextField fullWidth size="small" label="New Name" value={platformName}
                    onChange={e => setPlatformName(e.target.value)} placeholder={currentName} />
                  <Button variant="contained" disabled={!platformName || nameMut.isPending} onClick={() => nameMut.mutate()}>
                    {nameMut.isPending ? <CircularProgress size={20} /> : <Save size={16} />}
                  </Button>
                </Box>
              </Box>
            </Grid>

            {/* Exchange Rate */}
            <Grid item xs={12} md={6}>
              <Box sx={CARD}>
                <Typography sx={{ color: '#fff', fontWeight: 600, mb: 0.5 }}>EUR/NGN Exchange Rate</Typography>
                <Typography sx={{ color: MUTED, fontSize: 13, mb: 2 }}>Current: <strong style={{ color: '#6c63ff' }}>₦{currentRate.toLocaleString()}</strong> per €1</Typography>
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <TextField fullWidth size="small" label="New Rate (₦ per €1)" type="number" value={newRate}
                    onChange={e => setNewRate(e.target.value)}
                    helperText={newRate ? `€100 = ₦${(parseFloat(newRate) * 100).toLocaleString()}` : ''} />
                  <Button variant="contained" disabled={!newRate || rateMut.isPending} onClick={() => rateMut.mutate()}>
                    {rateMut.isPending ? <CircularProgress size={20} /> : <Save size={16} />}
                  </Button>
                </Box>
              </Box>
            </Grid>

            {/* Earning Mode */}
            <Grid item xs={12} md={6}>
              <Box sx={CARD}>
                <Typography sx={{ color: '#fff', fontWeight: 600, mb: 0.5 }}>Earning Mode</Typography>
                <Typography sx={{ color: MUTED, fontSize: 13, mb: 2 }}>
                  Current: <Chip label={currentMode} color={currentMode === 'automatic' ? 'success' : 'warning'} size="small" />
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Button variant={earningMode === 'automatic' ? 'contained' : 'outlined'} color="success"
                    onClick={() => setEarningMode('automatic')}>🤖 Automatic</Button>
                  <Button variant={earningMode === 'manual' ? 'contained' : 'outlined'} color="warning"
                    onClick={() => setEarningMode('manual')}>✋ Manual</Button>
                  <Button variant="contained" disabled={modeMut.isPending} onClick={() => modeMut.mutate()}>
                    {modeMut.isPending ? <CircularProgress size={20} /> : 'Apply'}
                  </Button>
                </Box>
              </Box>
            </Grid>

            {/* Global Lock */}
            <Grid item xs={12} md={6}>
              <Box sx={{ ...CARD, border: isLocked ? '2px solid #f87171' : '1px solid rgba(255,255,255,0.06)' }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <Typography sx={{ color: '#fff', fontWeight: 600 }}>Global Account Lock</Typography>
                  <Chip label={isLocked ? '🔒 LOCKED' : '✅ ACTIVE'} color={isLocked ? 'error' : 'success'} size="small" />
                </Box>
                <Typography sx={{ color: MUTED, fontSize: 13, mb: 2 }}>
                  {isLocked ? `Locked: ${lockData?.data?.reason || 'No reason given'}` : 'All accounts are active'}
                </Typography>
                <TextField fullWidth size="small" label="Lock Reason" value={lockReason}
                  onChange={e => setLockReason(e.target.value)} sx={{ mb: 1.5 }} />
                <Box sx={{ display: 'flex', gap: 1 }}>
                  <Button fullWidth variant="contained" color="error" disabled={isLocked || lockMut.isPending}
                    onClick={() => lockMut.mutate(true)}>🔒 Lock All</Button>
                  <Button fullWidth variant="contained" color="success" disabled={!isLocked || lockMut.isPending}
                    onClick={() => lockMut.mutate(false)}>🔓 Unlock All</Button>
                </Box>
              </Box>
            </Grid>
          </Grid>

          <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>
            <Alert severity={snackbar.severity} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>{snackbar.message}</Alert>
          </Snackbar>
        </Box>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
