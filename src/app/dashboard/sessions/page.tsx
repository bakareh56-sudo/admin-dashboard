'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import {
  Box, Card, CardContent, Typography, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Button, Chip, Alert, Dialog, DialogTitle, DialogContent,
  DialogActions, CircularProgress, Paper, IconButton, Tooltip, Snackbar,
  TextField, Grid, TablePagination, Tabs, Tab,
} from '@mui/material'
import { Shield, Monitor, Smartphone, Globe, Clock, MapPin, Trash2, CheckCircle, XCircle, Search } from 'lucide-react'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'

const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1' })
api.interceptors.request.use(cfg => { const t = localStorage.getItem('admin_token'); if (t) cfg.headers.Authorization = `Bearer ${t}`; return cfg })

export default function SessionsPage() {
  const [tab, setTab] = useState(0)
  const [page, setPage] = useState(0)
  const [limit] = useState(20)
  const [revokeDialog, setRevokeDialog] = useState<{ open: boolean; sessionId: string | null; all?: boolean }>({ open: false, sessionId: null })
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' })
  const [userSearch, setUserSearch] = useState('')
  const qc = useQueryClient()

  // Own sessions — use the enhanced-admin route
  const { data: sessionsData, isLoading: sessionsLoading } = useQuery({
    queryKey: ['my-sessions'],
    queryFn: () => api.get('/admin/sessions').then(r => r.data),
    refetchInterval: 30000,
  })

  // Own login history — use the enhanced-admin route
  const { data: historyData } = useQuery({
    queryKey: ['login-history'],
    queryFn: () => api.get('/admin/login-history').then(r => r.data),
    enabled: tab === 1,
  })

  // All active sessions (admin view) — system-admin route
  const { data: allSessionsData, isLoading: allLoading } = useQuery({
    queryKey: ['all-sessions', page, limit, userSearch],
    queryFn: () => api.get('/admin/sessions/all', { params: { page: page + 1, limit, userId: userSearch || undefined } }).then(r => r.data),
    enabled: tab === 2,
    refetchInterval: 30000,
  })

  const onSuccess = (msg: string) => { qc.invalidateQueries({ queryKey: ['my-sessions'] }); qc.invalidateQueries({ queryKey: ['all-sessions'] }); setSnackbar({ open: true, message: msg, severity: 'success' }); setRevokeDialog({ open: false, sessionId: null }) }
  const onError = (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Failed', severity: 'error' })

  const revokeMut = useMutation({
    mutationFn: (sessionId: string) => api.post(`/admin/sessions/${sessionId}/logout`),
    onSuccess: () => onSuccess('Session revoked'), onError,
  })

  const revokeAllMut = useMutation({
    mutationFn: () => api.post('/admin/sessions/logout-others'),
    onSuccess: () => onSuccess('All other sessions revoked'), onError,
  })

  const forceLogoutUserMut = useMutation({
    mutationFn: (userId: string) => api.post(`/admin/users/${userId}/force-logout`),
    onSuccess: () => onSuccess('User force logged out'), onError,
  })

  const sessions = sessionsData?.data?.sessions || sessionsData?.data || []
  const history = historyData?.data?.history || historyData?.data || []
  const allSessions = allSessionsData?.data?.sessions || []

  const getDevice = (ua: string) => {
    const u = ua?.toLowerCase() || ''
    if (u.includes('mobile') || u.includes('android') || u.includes('iphone')) return <Smartphone size={16} />
    return <Monitor size={16} />
  }

  const getBrowser = (ua: string) => {
    const u = ua?.toLowerCase() || ''
    if (u.includes('chrome')) return 'Chrome'
    if (u.includes('firefox')) return 'Firefox'
    if (u.includes('safari')) return 'Safari'
    if (u.includes('edge')) return 'Edge'
    return 'Unknown'
  }

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ p: 3 }}>
          <Typography variant="h4" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Shield size={28} /> Session Management
          </Typography>

          <Paper sx={{ mb: 2 }}>
            <Tabs value={tab} onChange={(_, v) => setTab(v)}>
              <Tab label="My Sessions" />
              <Tab label="My Login History" />
              <Tab label="All User Sessions (Admin)" />
            </Tabs>
          </Paper>

          {tab === 0 && (
            <Card>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                  <Typography variant="h6">Active Sessions</Typography>
                  <Button variant="outlined" color="error" startIcon={<Trash2 size={16} />}
                    onClick={() => setRevokeDialog({ open: true, sessionId: null, all: true })}>
                    Revoke All Other Sessions
                  </Button>
                </Box>
                {sessionsLoading ? <CircularProgress size={24} /> : (
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Device</TableCell>
                          <TableCell>IP Address</TableCell>
                          <TableCell>Location</TableCell>
                          <TableCell>Last Activity</TableCell>
                          <TableCell>Status</TableCell>
                          <TableCell>Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {sessions.map((s: any) => (
                          <TableRow key={s._id} hover>
                            <TableCell>
                              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                {getDevice(s.user_agent)}
                                <Box>
                                  <Typography variant="body2">{getBrowser(s.user_agent)}</Typography>
                                  <Typography variant="caption" color="textSecondary">{s.user_agent?.slice(0, 40)}…</Typography>
                                </Box>
                              </Box>
                            </TableCell>
                            <TableCell><Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}><Globe size={14} />{s.ip_address}</Box></TableCell>
                            <TableCell><Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}><MapPin size={14} />{s.location?.city}, {s.location?.country}</Box></TableCell>
                            <TableCell><Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}><Clock size={14} />{new Date(s.last_activity).toLocaleString()}</Box></TableCell>
                            <TableCell><Chip label={s.is_active ? 'Active' : 'Revoked'} color={s.is_active ? 'success' : 'error'} size="small" /></TableCell>
                            <TableCell>
                              {s.is_active && (
                                <Tooltip title="Revoke">
                                  <IconButton size="small" color="error" onClick={() => setRevokeDialog({ open: true, sessionId: s._id })}>
                                    <Trash2 size={14} />
                                  </IconButton>
                                </Tooltip>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                        {!sessions.length && <TableRow><TableCell colSpan={6} align="center">No sessions found</TableCell></TableRow>}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </CardContent>
            </Card>
          )}

          {tab === 1 && (
            <Card>
              <CardContent>
                <Typography variant="h6" gutterBottom>Recent Login Activity</Typography>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Status</TableCell>
                        <TableCell>Device</TableCell>
                        <TableCell>IP Address</TableCell>
                        <TableCell>Location</TableCell>
                        <TableCell>Time</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {history.slice(0, 50).map((h: any) => (
                        <TableRow key={h._id} hover>
                          <TableCell>{h.success ? <CheckCircle size={16} color="green" /> : <XCircle size={16} color="red" />}</TableCell>
                          <TableCell><Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>{getDevice(h.user_agent)}{getBrowser(h.user_agent)}</Box></TableCell>
                          <TableCell>{h.ip_address}</TableCell>
                          <TableCell>{h.location?.city}, {h.location?.country}</TableCell>
                          <TableCell><Typography variant="caption">{new Date(h.timestamp).toLocaleString()}</Typography></TableCell>
                        </TableRow>
                      ))}
                      {!history.length && <TableRow><TableCell colSpan={5} align="center">No login history</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </TableContainer>
              </CardContent>
            </Card>
          )}

          {tab === 2 && (
            <Paper>
              <Box sx={{ p: 2, display: 'flex', gap: 2 }}>
                <TextField size="small" placeholder="Filter by User ID…" value={userSearch}
                  onChange={e => { setUserSearch(e.target.value); setPage(0) }}
                  InputProps={{ startAdornment: <Search size={16} style={{ marginRight: 8 }} /> }} />
              </Box>
              {allLoading ? <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box> : (
                <>
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>User</TableCell>
                          <TableCell>Device</TableCell>
                          <TableCell>IP</TableCell>
                          <TableCell>Last Activity</TableCell>
                          <TableCell>Status</TableCell>
                          <TableCell>Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {allSessions.map((s: any) => (
                          <TableRow key={s._id} hover>
                            <TableCell>
                              <Typography variant="body2">{s.user?.username || s.user_id}</Typography>
                              <Typography variant="caption" color="textSecondary">{s.user?.email}</Typography>
                            </TableCell>
                            <TableCell><Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>{getDevice(s.user_agent)}{getBrowser(s.user_agent)}</Box></TableCell>
                            <TableCell>{s.ip_address}</TableCell>
                            <TableCell><Typography variant="caption">{new Date(s.last_activity).toLocaleString()}</Typography></TableCell>
                            <TableCell><Chip label={s.is_active ? 'Active' : 'Revoked'} color={s.is_active ? 'success' : 'error'} size="small" /></TableCell>
                            <TableCell>
                              {s.is_active && (
                                <Box sx={{ display: 'flex', gap: 1 }}>
                                  <Button size="small" color="error" variant="outlined" startIcon={<Trash2 size={12} />}
                                    onClick={() => revokeMut.mutate(s._id)}>Revoke</Button>
                                  <Button size="small" color="warning" variant="outlined"
                                    onClick={() => forceLogoutUserMut.mutate(s.user_id || s.user?._id)}>
                                    Force Logout
                                  </Button>
                                </Box>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                        {!allSessions.length && <TableRow><TableCell colSpan={6} align="center">No sessions found</TableCell></TableRow>}
                      </TableBody>
                    </Table>
                  </TableContainer>
                  <TablePagination component="div" count={allSessionsData?.data?.pagination?.total || 0}
                    page={page} onPageChange={(_, p) => setPage(p)} rowsPerPage={limit} onRowsPerPageChange={() => {}} />
                </>
              )}
            </Paper>
          )}

          {/* Revoke Dialog */}
          <Dialog open={revokeDialog.open} onClose={() => setRevokeDialog({ open: false, sessionId: null })} maxWidth="xs" fullWidth>
            <DialogTitle>{revokeDialog.all ? 'Revoke All Other Sessions' : 'Revoke Session'}</DialogTitle>
            <DialogContent>
              <Typography sx={{ pt: 1 }}>
                {revokeDialog.all ? 'This will log you out from all other devices.' : 'This will log the user out from this device.'}
              </Typography>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setRevokeDialog({ open: false, sessionId: null })}>Cancel</Button>
              <Button variant="contained" color="error"
                disabled={revokeMut.isPending || revokeAllMut.isPending}
                onClick={() => revokeDialog.all ? revokeAllMut.mutate() : revokeDialog.sessionId && revokeMut.mutate(revokeDialog.sessionId)}>
                {revokeMut.isPending || revokeAllMut.isPending ? <CircularProgress size={20} /> : 'Revoke'}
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
