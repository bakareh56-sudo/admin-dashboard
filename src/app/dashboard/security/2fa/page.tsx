
'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import {
  Box, Typography, Card, CardContent, Button, TextField, CircularProgress,
  Alert, Snackbar, Chip, Divider, Grid,
} from '@mui/material'
import { Shield, Key, RefreshCw } from 'lucide-react'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'

const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1' })
api.interceptors.request.use(cfg => { const t = localStorage.getItem('admin_token'); if (t) cfg.headers.Authorization = `Bearer ${t}`; return cfg })

const CARD = { bgcolor: '#1a1d2e', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.06)', p: 3 }
const MUTED = 'rgba(255,255,255,0.45)'

export default function TwoFAPage() {
  const [token, setToken] = useState('')
  const [password, setPassword] = useState('')
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' })
  const qc = useQueryClient()

  const ok = (msg: string) => setSnackbar({ open: true, message: msg, severity: 'success' })
  const err = (e: any) => setSnackbar({ open: true, message: e?.response?.data?.message || 'Failed', severity: 'error' })

  const { data: statusData, isLoading } = useQuery({
    queryKey: ['2fa-status'],
    queryFn: () => api.get('/admin/2fa/status').then(r => r.data),
  })

  const setupMut = useMutation({
    mutationFn: () => api.post('/admin/2fa/setup'),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['2fa-status'] }); ok('2FA setup initiated — scan the QR code') },
    onError: err,
  })

  const confirmMut = useMutation({
    mutationFn: () => api.post('/admin/2fa/confirm', { token }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['2fa-status'] }); ok('2FA enabled successfully'); setToken('') },
    onError: err,
  })

  const disableMut = useMutation({
    mutationFn: () => api.post('/admin/2fa/disable', { password }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['2fa-status'] }); ok('2FA disabled'); setPassword('') },
    onError: err,
  })

  const backupMut = useMutation({
    mutationFn: () => api.post('/admin/2fa/backup-codes'),
    onSuccess: (res: any) => ok(`Backup codes: ${res.data?.data?.codes?.join(', ')}`),
    onError: err,
  })

  const status = statusData?.data
  const is2FAEnabled = status?.enabled || false
  const qrCode = status?.qrCodeData || setupMut.data?.data?.qrCodeData
  const secret = status?.secret || setupMut.data?.data?.secret

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 3 }}>
            <Shield size={28} color="#6c63ff" />
            <Typography variant="h4" sx={{ color: '#fff', fontWeight: 700 }}>Two-Factor Authentication</Typography>
            <Chip label={is2FAEnabled ? '✅ Enabled' : '❌ Disabled'} color={is2FAEnabled ? 'success' : 'error'} />
          </Box>

          {isLoading ? <CircularProgress sx={{ color: '#6c63ff' }} /> : (
            <Grid container spacing={3}>
              {/* Status + Setup */}
              <Grid item xs={12} md={6}>
                <Box sx={CARD}>
                  <Typography sx={{ color: '#fff', fontWeight: 600, mb: 1 }}>
                    {is2FAEnabled ? 'Manage 2FA' : 'Enable 2FA'}
                  </Typography>
                  <Typography sx={{ color: MUTED, fontSize: 13, mb: 2 }}>
                    {is2FAEnabled
                      ? 'Two-factor authentication is active on your account.'
                      : 'Protect your admin account with Google Authenticator or similar app.'}
                  </Typography>

                  {!is2FAEnabled && (
                    <>
                      <Button variant="contained" startIcon={<Shield size={16} />}
                        disabled={setupMut.isPending} onClick={() => setupMut.mutate()} sx={{ mb: 2 }}>
                        {setupMut.isPending ? <CircularProgress size={20} /> : 'Setup 2FA'}
                      </Button>

                      {(qrCode || secret) && (
                        <Box sx={{ mt: 2 }}>
                          <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)', mb: 2 }} />
                          <Typography sx={{ color: '#fff', fontWeight: 600, mb: 1 }}>Scan QR Code</Typography>
                          {qrCode && (
                            <Box component="img" src={qrCode} sx={{ width: 180, height: 180, display: 'block', mb: 1 }} />
                          )}
                          {secret && (
                            <Typography sx={{ color: MUTED, fontSize: 12, mb: 2 }}>
                              Manual key: <code style={{ color: '#6c63ff' }}>{secret}</code>
                            </Typography>
                          )}
                          <TextField fullWidth size="small" label="Enter 6-digit code to confirm"
                            value={token} onChange={e => setToken(e.target.value)} inputProps={{ maxLength: 6 }} sx={{ mb: 1 }} />
                          <Button fullWidth variant="contained" color="success"
                            disabled={token.length !== 6 || confirmMut.isPending} onClick={() => confirmMut.mutate()}>
                            {confirmMut.isPending ? <CircularProgress size={20} /> : 'Confirm & Enable'}
                          </Button>
                        </Box>
                      )}
                    </>
                  )}

                  {is2FAEnabled && (
                    <Box>
                      <TextField fullWidth size="small" label="Enter password to disable 2FA" type="password"
                        value={password} onChange={e => setPassword(e.target.value)} sx={{ mb: 1 }} />
                      <Button fullWidth variant="contained" color="error"
                        disabled={!password || disableMut.isPending} onClick={() => disableMut.mutate()}>
                        {disableMut.isPending ? <CircularProgress size={20} /> : 'Disable 2FA'}
                      </Button>
                    </Box>
                  )}
                </Box>
              </Grid>

              {/* Backup Codes */}
              <Grid item xs={12} md={6}>
                <Box sx={CARD}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                    <Key size={20} color="#f59e0b" />
                    <Typography sx={{ color: '#fff', fontWeight: 600 }}>Backup Codes</Typography>
                  </Box>
                  <Typography sx={{ color: MUTED, fontSize: 13, mb: 2 }}>
                    Generate one-time backup codes to use if you lose access to your authenticator app.
                    Store them securely.
                  </Typography>
                  <Button variant="outlined" startIcon={<RefreshCw size={16} />}
                    disabled={!is2FAEnabled || backupMut.isPending} onClick={() => backupMut.mutate()}>
                    {backupMut.isPending ? <CircularProgress size={20} /> : 'Generate Backup Codes'}
                  </Button>
                  {!is2FAEnabled && (
                    <Typography sx={{ color: MUTED, fontSize: 12, mt: 1 }}>Enable 2FA first to generate backup codes.</Typography>
                  )}
                </Box>
              </Grid>
            </Grid>
          )}

          <Snackbar open={snackbar.open} autoHideDuration={6000} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>
            <Alert severity={snackbar.severity} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>{snackbar.message}</Alert>
          </Snackbar>
        </Box>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
