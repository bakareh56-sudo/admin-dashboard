'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import {
  Box, Typography, Paper, Card, CardContent, Button, TextField, Dialog,
  DialogTitle, DialogContent, DialogActions, Alert, Snackbar, CircularProgress,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip,
  IconButton, Tooltip, Grid, FormControl, InputLabel, Select, MenuItem,
  Tabs, Tab,
} from '@mui/material'
import { Delete as DeleteIcon, Security as SecurityIcon, Warning as WarningIcon, Block as BlockIcon } from '@mui/icons-material'
import { Shield, UserX, UserCheck } from 'lucide-react'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'

const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1' })
api.interceptors.request.use(cfg => {
  const t = localStorage.getItem('admin_token')
  if (t) cfg.headers.Authorization = `Bearer ${t}`
  return cfg
})

export default function SecurityPage() {
  const [tab, setTab] = useState(0)
  const [ipDialog, setIpDialog] = useState(false)
  const [newIP, setNewIP] = useState('')
  const [newReason, setNewReason] = useState('')
  const [duration, setDuration] = useState('')
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' })
  const qc = useQueryClient()

  const ok = (msg: string) => { setSnackbar({ open: true, message: msg, severity: 'success' }); qc.invalidateQueries({ queryKey: ['sec-ips'] }); qc.invalidateQueries({ queryKey: ['sec-blocked'] }); qc.invalidateQueries({ queryKey: ['sec-alerts'] }) }
  const err = (e: any) => setSnackbar({ open: true, message: e?.response?.data?.message || 'Failed', severity: 'error' })

  // IP Blacklist
  const { data: ipsData, isLoading: ipsLoading } = useQuery({
    queryKey: ['sec-ips'],
    queryFn: () => api.get('/admin/ip-blacklist').then(r => r.data),
    refetchInterval: 30000,
  })

  const { data: ipStats } = useQuery({
    queryKey: ['sec-ip-stats'],
    queryFn: () => api.get('/admin/ip-blacklist/stats').then(r => r.data),
  })

  // Blocked users
  const { data: blockedData, isLoading: blockedLoading } = useQuery({
    queryKey: ['sec-blocked'],
    queryFn: () => api.get('/admin/security/users/blocked').then(r => r.data),
    enabled: tab === 1,
    refetchInterval: 30000,
  })

  // Security alerts
  const { data: alertsData, isLoading: alertsLoading } = useQuery({
    queryKey: ['sec-alerts'],
    queryFn: () => api.get('/admin/security/alerts').then(r => r.data),
    enabled: tab === 2,
    refetchInterval: 30000,
  })

  const addIPMut = useMutation({
    mutationFn: () => api.post('/admin/ip-blacklist', {
      ip_address: newIP,
      reason: newReason,
      duration: duration ? parseInt(duration) * 3600000 : null,
    }),
    onSuccess: () => { ok('IP blacklisted'); setIpDialog(false); setNewIP(''); setNewReason(''); setDuration('') },
    onError: err,
  })

  const removeIPMut = useMutation({
    mutationFn: (ip: string) => api.delete(`/admin/ip-blacklist/${ip}`),
    onSuccess: () => ok('IP removed from blacklist'),
    onError: err,
  })

  const unblockUserMut = useMutation({
    mutationFn: (userId: string) => api.post(`/admin/security/users/${userId}/unblock`),
    onSuccess: () => ok('User unblocked'),
    onError: err,
  })

  const ips = ipsData?.data?.ips || []
  const stats = ipStats?.data?.stats || {}
  const blockedUsers = blockedData?.data?.users || blockedData?.data || []
  const alerts = alertsData?.data?.alerts || alertsData?.data || []

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ p: 3 }}>
          <Typography variant="h4" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <SecurityIcon /> Security Management
          </Typography>

          {/* Stats */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {[
              { label: 'Blacklisted IPs', value: stats.total_blacklisted || ips.length, color: 'error.main', icon: <BlockIcon /> },
              { label: 'Auto-Generated', value: stats.auto_generated || 0, color: 'warning.main', icon: <WarningIcon /> },
              { label: 'Blocked Requests', value: (stats.total_blocked_requests || 0).toLocaleString(), color: 'primary.main', icon: <Shield size={20} /> },
              { label: 'Expiring Soon', value: stats.expiring_soon || 0, color: 'info.main', icon: <WarningIcon /> },
            ].map(s => (
              <Grid item xs={6} md={3} key={s.label}>
                <Card>
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>{s.icon}<Typography variant="body2" color="textSecondary">{s.label}</Typography></Box>
                    <Typography variant="h5" color={s.color}>{s.value}</Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>

          <Paper sx={{ mb: 2 }}>
            <Tabs value={tab} onChange={(_, v) => setTab(v)}>
              <Tab label="IP Blacklist" />
              <Tab label="Blocked Users" />
              <Tab label="Security Alerts" />
            </Tabs>
          </Paper>

          {/* ── IP Blacklist ── */}
          {tab === 0 && (
            <Paper sx={{ p: 2 }}>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                <Typography variant="h6">Blacklisted IPs</Typography>
                <Button variant="contained" color="error" onClick={() => setIpDialog(true)}>+ Add IP</Button>
              </Box>
              {ipsLoading ? <CircularProgress /> : (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>IP Address</TableCell>
                        <TableCell>Reason</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell>Blocked Requests</TableCell>
                        <TableCell>Created</TableCell>
                        <TableCell>Expires</TableCell>
                        <TableCell>Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {ips.map((ip: any) => (
                        <TableRow key={ip._id} hover>
                          <TableCell><Typography fontFamily="monospace" variant="body2">{ip.ip_address}</Typography></TableCell>
                          <TableCell>{ip.reason}</TableCell>
                          <TableCell>
                            <Chip label={ip.is_active ? 'Active' : 'Inactive'} color={ip.is_active ? 'error' : 'default'} size="small" />
                            {ip.auto_generated && <Chip label="Auto" size="small" color="warning" sx={{ ml: 0.5 }} />}
                          </TableCell>
                          <TableCell>{(ip.blocked_requests || 0).toLocaleString()}</TableCell>
                          <TableCell><Typography variant="caption">{new Date(ip.created_at).toLocaleDateString()}</Typography></TableCell>
                          <TableCell><Typography variant="caption">{ip.expires_at ? new Date(ip.expires_at).toLocaleDateString() : 'Never'}</Typography></TableCell>
                          <TableCell>
                            {ip.is_active && (
                              <Tooltip title="Remove from blacklist">
                                <IconButton size="small" color="error" onClick={() => removeIPMut.mutate(ip.ip_address)}>
                                  <DeleteIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                      {!ips.length && <TableRow><TableCell colSpan={7} align="center">No blacklisted IPs</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Paper>
          )}

          {/* ── Blocked Users ── */}
          {tab === 1 && (
            <Paper sx={{ p: 2 }}>
              <Typography variant="h6" gutterBottom>Blocked Users</Typography>
              {blockedLoading ? <CircularProgress /> : (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>User</TableCell>
                        <TableCell>Reason</TableCell>
                        <TableCell>Blocked At</TableCell>
                        <TableCell>Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {blockedUsers.map((u: any) => (
                        <TableRow key={u._id} hover>
                          <TableCell>
                            <Typography variant="body2">{u.username || u.email}</Typography>
                            <Typography variant="caption" color="textSecondary">{u.email}</Typography>
                          </TableCell>
                          <TableCell>{u.block_reason || '—'}</TableCell>
                          <TableCell><Typography variant="caption">{u.blocked_at ? new Date(u.blocked_at).toLocaleString() : '—'}</Typography></TableCell>
                          <TableCell>
                            <Button size="small" color="success" variant="outlined" startIcon={<UserCheck size={14} />}
                              onClick={() => unblockUserMut.mutate(u._id)}>
                              Unblock
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                      {!blockedUsers.length && <TableRow><TableCell colSpan={4} align="center">No blocked users</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Paper>
          )}

          {/* ── Security Alerts ── */}
          {tab === 2 && (
            <Paper sx={{ p: 2 }}>
              <Typography variant="h6" gutterBottom>Security Alerts</Typography>
              {alertsLoading ? <CircularProgress /> : (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Severity</TableCell>
                        <TableCell>User</TableCell>
                        <TableCell>IP Address</TableCell>
                        <TableCell>Description</TableCell>
                        <TableCell>Time</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {alerts.map((a: any) => (
                        <TableRow key={a._id} hover>
                          <TableCell>
                            <Chip label={a.severity || 'medium'} size="small"
                              color={a.severity === 'critical' ? 'error' : a.severity === 'high' ? 'warning' : 'info'} />
                          </TableCell>
                          <TableCell><Typography variant="caption">{a.userId || a.user_id || '—'}</Typography></TableCell>
                          <TableCell><Typography fontFamily="monospace" variant="caption">{a.ipAddress || a.ip_address || '—'}</Typography></TableCell>
                          <TableCell>{a.description || a.message || '—'}</TableCell>
                          <TableCell><Typography variant="caption">{new Date(a.timestamp || a.created_at).toLocaleString()}</Typography></TableCell>
                        </TableRow>
                      ))}
                      {!alerts.length && <TableRow><TableCell colSpan={5} align="center">No security alerts</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Paper>
          )}

          {/* Add IP Dialog */}
          <Dialog open={ipDialog} onClose={() => setIpDialog(false)} maxWidth="sm" fullWidth>
            <DialogTitle>Add IP to Blacklist</DialogTitle>
            <DialogContent>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
                <TextField fullWidth label="IP Address" placeholder="192.168.1.1" value={newIP} onChange={e => setNewIP(e.target.value)} required />
                <TextField fullWidth label="Reason" multiline rows={2} value={newReason} onChange={e => setNewReason(e.target.value)} required />
                <TextField fullWidth label="Duration (hours, leave empty = permanent)" type="number" value={duration} onChange={e => setDuration(e.target.value)} />
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setIpDialog(false)}>Cancel</Button>
              <Button variant="contained" color="error" disabled={!newIP || !newReason || addIPMut.isPending}
                onClick={() => addIPMut.mutate()}>
                {addIPMut.isPending ? <CircularProgress size={20} /> : 'Blacklist IP'}
              </Button>
            </DialogActions>
          </Dialog>

          <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>
            <Alert severity={snackbar.severity} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>{snackbar.message}</Alert>
          </Snackbar>
        </Box>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
