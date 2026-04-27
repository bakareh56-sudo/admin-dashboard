'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import {
  Box, Paper, Card, CardContent, Grid, Typography, CircularProgress,
  Alert, Chip, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Snackbar, Tabs, Tab, TablePagination, FormControl, InputLabel, Select, MenuItem,
} from '@mui/material'
import { AlertTriangle, Shield, Lock, Unlock, Flag, Eye } from 'lucide-react'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'
import { Line } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend } from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend)

const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1' })
api.interceptors.request.use(cfg => { const t = localStorage.getItem('admin_token'); if (t) cfg.headers.Authorization = `Bearer ${t}`; return cfg })

export default function RiskPage() {
  const [tab, setTab] = useState(0)
  const [selected, setSelected] = useState<any>(null)
  const [dialog, setDialog] = useState<'isolate' | 'release' | 'flag' | 'view' | null>(null)
  const [reason, setReason] = useState('')
  const [page, setPage] = useState(0)
  const [limit] = useState(20)
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' })
  const qc = useQueryClient()

  const { data: metricsData } = useQuery({
    queryKey: ['risk-metrics'],
    queryFn: () => api.get('/risk/admin/risk-metrics').then(r => r.data),
    refetchInterval: 60000,
  })

  const { data: alertsData, isLoading } = useQuery({
    queryKey: ['fraud-alerts', page, limit],
    queryFn: () => api.get('/risk/admin/fraud-alerts', { params: { page: page + 1, limit } }).then(r => r.data),
    refetchInterval: 30000,
  })

  const { data: blockedData } = useQuery({
    queryKey: ['blocked-users'],
    queryFn: () => api.get('/admin/security/users/blocked').then(r => r.data),
    enabled: tab === 1,
  })

  const onSuccess = (msg: string) => { qc.invalidateQueries({ queryKey: ['fraud-alerts'] }); qc.invalidateQueries({ queryKey: ['risk-metrics'] }); qc.invalidateQueries({ queryKey: ['blocked-users'] }); setSnackbar({ open: true, message: msg, severity: 'success' }); setDialog(null); setSelected(null); setReason('') }
  const onError = (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Action failed', severity: 'error' })

  const isolateMut = useMutation({
    mutationFn: () => api.post(`/risk/admin/users/${selected?.userId}/isolate`, { reason }),
    onSuccess: () => onSuccess('User isolated'), onError,
  })

  const releaseMut = useMutation({
    mutationFn: () => api.post(`/risk/admin/users/${selected?.userId}/release`),
    onSuccess: () => onSuccess('User released'), onError,
  })

  const blockMut = useMutation({
    mutationFn: () => api.post(`/admin/security/users/${selected?.userId}/block`, { reason }),
    onSuccess: () => onSuccess('User blocked'), onError,
  })

  const unblockMut = useMutation({
    mutationFn: (userId: string) => api.post(`/admin/security/users/${userId}/unblock`),
    onSuccess: () => onSuccess('User unblocked'), onError,
  })

  const metrics = metricsData?.data || {}
  const alerts = alertsData?.data?.alerts || alertsData?.data || []
  const blocked = blockedData?.data?.users || []

  const trendData = {
    labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5', 'Week 6'],
    datasets: [
      { label: 'High Risk Users', data: metrics.weeklyTrend || [0, 0, 0, 0, 0, 0], borderColor: '#f44336', backgroundColor: 'rgba(244,67,54,0.1)', tension: 0.3 },
      { label: 'Fraud Alerts', data: metrics.alertTrend || [0, 0, 0, 0, 0, 0], borderColor: '#ff9800', backgroundColor: 'rgba(255,152,0,0.1)', tension: 0.3 },
    ],
  }

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ p: 3 }}>
          <Typography variant="h4" gutterBottom>Risk & Fraud Management</Typography>

          {/* Metrics */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {[
              { label: 'High Risk Users', value: metrics.highRiskUsers || 0, color: 'error.main', icon: <AlertTriangle size={24} /> },
              { label: 'Isolated Users', value: metrics.isolatedUsers || 0, color: 'warning.main', icon: <Lock size={24} /> },
              { label: 'Fraud Alerts (7d)', value: metrics.recentAlerts || 0, color: 'error.main', icon: <Flag size={24} /> },
              { label: 'Blocked Users', value: metrics.blockedUsers || 0, color: 'text.secondary', icon: <Shield size={24} /> },
            ].map(s => (
              <Grid item xs={6} md={3} key={s.label}>
                <Card><CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Box>
                      <Typography color="textSecondary" variant="body2">{s.label}</Typography>
                      <Typography variant="h4" color={s.color}>{s.value}</Typography>
                    </Box>
                    {s.icon}
                  </Box>
                </CardContent></Card>
              </Grid>
            ))}
          </Grid>

          {/* Trend Chart */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Typography variant="h6" gutterBottom>Risk Trend (6 Weeks)</Typography>
              <Box sx={{ height: 250 }}>
                <Line data={trendData} options={{ responsive: true, maintainAspectRatio: false }} />
              </Box>
            </CardContent>
          </Card>

          <Paper sx={{ mb: 2 }}>
            <Tabs value={tab} onChange={(_, v) => setTab(v)}>
              <Tab label="Fraud Alerts" />
              <Tab label="Blocked Users" />
            </Tabs>
          </Paper>

          {tab === 0 && (
            <Paper>
              {isLoading ? <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box> : (
                <>
                  <TableContainer>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>User ID</TableCell>
                          <TableCell>Risk Type</TableCell>
                          <TableCell>Fraud Score</TableCell>
                          <TableCell>Severity</TableCell>
                          <TableCell>Status</TableCell>
                          <TableCell>Date</TableCell>
                          <TableCell>Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {alerts.map((a: any) => (
                          <TableRow key={a._id || a.id} hover>
                            <TableCell><Typography variant="caption" fontFamily="monospace">{a.userId}</Typography></TableCell>
                            <TableCell>{a.riskType}</TableCell>
                            <TableCell><Chip label={a.fraudScore} size="small" color={a.fraudScore > 70 ? 'error' : 'warning'} /></TableCell>
                            <TableCell><Chip label={a.severity} size="small" color={a.severity === 'HIGH' ? 'error' : 'warning'} /></TableCell>
                            <TableCell><Chip label={a.isIsolated ? 'Isolated' : 'Active'} size="small" color={a.isIsolated ? 'default' : 'error'} /></TableCell>
                            <TableCell><Typography variant="caption">{new Date(a.createdAt).toLocaleDateString()}</Typography></TableCell>
                            <TableCell>
                              <Box sx={{ display: 'flex', gap: 0.5 }}>
                                <Button size="small" variant="outlined" startIcon={<Eye size={12} />} onClick={() => { setSelected(a); setDialog('view') }}>View</Button>
                                {!a.isIsolated
                                  ? <Button size="small" color="error" variant="contained" startIcon={<Lock size={12} />} onClick={() => { setSelected(a); setDialog('isolate') }}>Isolate</Button>
                                  : <Button size="small" color="success" variant="contained" startIcon={<Unlock size={12} />} onClick={() => { setSelected(a); setDialog('release') }}>Release</Button>
                                }
                                <Button size="small" color="warning" variant="outlined" startIcon={<Flag size={12} />} onClick={() => { setSelected(a); setDialog('flag') }}>Block</Button>
                              </Box>
                            </TableCell>
                          </TableRow>
                        ))}
                        {!alerts.length && <TableRow><TableCell colSpan={7} align="center">No fraud alerts</TableCell></TableRow>}
                      </TableBody>
                    </Table>
                  </TableContainer>
                  <TablePagination component="div" count={alertsData?.data?.pagination?.total || 0}
                    page={page} onPageChange={(_, p) => setPage(p)} rowsPerPage={limit} onRowsPerPageChange={() => {}} />
                </>
              )}
            </Paper>
          )}

          {tab === 1 && (
            <Paper>
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>User ID</TableCell>
                      <TableCell>Reason</TableCell>
                      <TableCell>Blocked At</TableCell>
                      <TableCell>Actions</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {blocked.map((u: any) => (
                      <TableRow key={u._id} hover>
                        <TableCell><Typography variant="caption" fontFamily="monospace">{u.userId || u._id}</Typography></TableCell>
                        <TableCell>{u.reason}</TableCell>
                        <TableCell><Typography variant="caption">{new Date(u.blockedAt || u.created_at).toLocaleString()}</Typography></TableCell>
                        <TableCell>
                          <Button size="small" color="success" variant="outlined" startIcon={<Unlock size={12} />}
                            onClick={() => unblockMut.mutate(u.userId || u._id)}>Unblock</Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {!blocked.length && <TableRow><TableCell colSpan={4} align="center">No blocked users</TableCell></TableRow>}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          )}

          {/* Dialogs */}
          <Dialog open={dialog === 'view'} onClose={() => setDialog(null)} maxWidth="sm" fullWidth>
            <DialogTitle>Alert Details</DialogTitle>
            <DialogContent>
              {selected && (
                <Box sx={{ pt: 1 }}>
                  {Object.entries(selected).map(([k, v]) => (
                    <Box key={k} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.5, borderBottom: '1px solid #f0f0f0' }}>
                      <Typography variant="body2" color="textSecondary">{k}</Typography>
                      <Typography variant="body2">{String(v)}</Typography>
                    </Box>
                  ))}
                </Box>
              )}
            </DialogContent>
            <DialogActions><Button onClick={() => setDialog(null)}>Close</Button></DialogActions>
          </Dialog>

          {(['isolate', 'flag'] as const).map(type => (
            <Dialog key={type} open={dialog === type} onClose={() => setDialog(null)} maxWidth="xs" fullWidth>
              <DialogTitle>{type === 'isolate' ? 'Isolate User' : 'Block User'}</DialogTitle>
              <DialogContent>
                <Typography sx={{ mb: 2, pt: 1 }}>User: <strong>{selected?.userId}</strong> | Score: <strong>{selected?.fraudScore}</strong></Typography>
                <TextField fullWidth multiline rows={3} label="Reason" value={reason} onChange={e => setReason(e.target.value)} />
              </DialogContent>
              <DialogActions>
                <Button onClick={() => setDialog(null)}>Cancel</Button>
                <Button variant="contained" color="error" disabled={!reason || isolateMut.isPending || blockMut.isPending}
                  onClick={() => type === 'isolate' ? isolateMut.mutate() : blockMut.mutate()}>
                  {isolateMut.isPending || blockMut.isPending ? <CircularProgress size={20} /> : type === 'isolate' ? 'Isolate' : 'Block'}
                </Button>
              </DialogActions>
            </Dialog>
          ))}

          <Dialog open={dialog === 'release'} onClose={() => setDialog(null)} maxWidth="xs" fullWidth>
            <DialogTitle>Release User</DialogTitle>
            <DialogContent><Typography sx={{ pt: 1 }}>Release isolation for user <strong>{selected?.userId}</strong>?</Typography></DialogContent>
            <DialogActions>
              <Button onClick={() => setDialog(null)}>Cancel</Button>
              <Button variant="contained" color="success" disabled={releaseMut.isPending} onClick={() => releaseMut.mutate()}>
                {releaseMut.isPending ? <CircularProgress size={20} /> : 'Release'}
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
