'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import {
  Box, Paper, Typography, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, Button, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, CircularProgress, Alert, Snackbar, Grid,
  Card, CardContent, TablePagination, Tabs, Tab,
} from '@mui/material'
import { Gift, Users, TrendingUp } from 'lucide-react'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'

const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1' })
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('admin_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

const fmt = (n: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n)

export default function ReferralsPage() {
  const [tab, setTab] = useState(0)
  const [page, setPage] = useState(0)
  const [limit, setLimit] = useState(10)
  const [commissionDialog, setCommissionDialog] = useState(false)
  const [commissionRate, setCommissionRate] = useState('')
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' })
  const queryClient = useQueryClient()

  const { data: statsData } = useQuery({
    queryKey: ['referral-stats'],
    queryFn: () => api.get('/admin/referrals/stats').then(r => r.data),
    refetchInterval: 60000,
  })

  const { data: referralsData, isLoading } = useQuery({
    queryKey: ['referrals', page, limit],
    queryFn: () => api.get('/admin/referrals', { params: { page: page + 1, limit } }).then(r => r.data),
    refetchInterval: 30000,
  })

  const { data: commissionsData } = useQuery({
    queryKey: ['commissions', page, limit],
    queryFn: () => api.get('/admin/referrals/commissions', { params: { page: page + 1, limit } }).then(r => r.data),
    enabled: tab === 1,
  })

  const updateCommissionMutation = useMutation({
    mutationFn: (rate: number) => api.post('/admin/settings', { key: 'referral_commission_rate', value: rate }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['referral-stats'] })
      setSnackbar({ open: true, message: 'Commission rate updated', severity: 'success' })
      setCommissionDialog(false)
    },
    onError: (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Failed', severity: 'error' }),
  })

  const stats = statsData?.data || {}

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="h4">Referral & Bonus System</Typography>
            <Button variant="outlined" startIcon={<Gift size={16} />} onClick={() => setCommissionDialog(true)}>
              Set Commission Rate
            </Button>
          </Box>

          {/* Stats */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {[
              { label: 'Total Referrals', value: stats.totalReferrals || 0, icon: <Users size={20} />, color: 'primary.main' },
              { label: 'Active Referrers', value: stats.activeReferrers || 0, icon: <Users size={20} />, color: 'success.main' },
              { label: 'Total Commissions Paid', value: fmt(stats.totalCommissions || 0), icon: <TrendingUp size={20} />, color: 'warning.main' },
              { label: 'Commission Rate', value: `${stats.commissionRate || 0}%`, icon: <Gift size={20} />, color: 'text.primary' },
            ].map(s => (
              <Grid item xs={12} sm={6} md={3} key={s.label}>
                <Card>
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      {s.icon}
                      <Typography color="textSecondary" variant="body2">{s.label}</Typography>
                    </Box>
                    <Typography variant="h6" color={s.color}>{s.value}</Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>

          <Paper sx={{ mb: 2 }}>
            <Tabs value={tab} onChange={(_, v) => { setTab(v); setPage(0) }}>
              <Tab label="Referral Tracking" />
              <Tab label="Commission History" />
            </Tabs>
          </Paper>

          {tab === 0 && (
            <Paper>
              {isLoading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box>
              ) : (
                <>
                  <TableContainer>
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableCell>Referrer</TableCell>
                          <TableCell>Referred User</TableCell>
                          <TableCell align="right">Commission Earned</TableCell>
                          <TableCell>Status</TableCell>
                          <TableCell>Date</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {(referralsData?.data?.referrals || []).map((r: any) => (
                          <TableRow key={r._id} hover>
                            <TableCell>
                              <Typography variant="body2">{r.referrer?.username}</Typography>
                              <Typography variant="caption" color="textSecondary">{r.referrer?.email}</Typography>
                            </TableCell>
                            <TableCell>
                              <Typography variant="body2">{r.referred?.username}</Typography>
                              <Typography variant="caption" color="textSecondary">{r.referred?.email}</Typography>
                            </TableCell>
                            <TableCell align="right">{fmt(r.commission || 0)}</TableCell>
                            <TableCell>
                              <Chip label={r.status || 'active'} color={r.status === 'paid' ? 'success' : 'warning'} size="small" />
                            </TableCell>
                            <TableCell>{new Date(r.created_at).toLocaleDateString()}</TableCell>
                          </TableRow>
                        ))}
                        {!(referralsData?.data?.referrals?.length) && (
                          <TableRow><TableCell colSpan={5} align="center">No referrals found</TableCell></TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </TableContainer>
                  <TablePagination
                    component="div"
                    count={referralsData?.data?.pagination?.total || 0}
                    page={page}
                    onPageChange={(_, p) => setPage(p)}
                    rowsPerPage={limit}
                    onRowsPerPageChange={e => { setLimit(parseInt(e.target.value)); setPage(0) }}
                  />
                </>
              )}
            </Paper>
          )}

          {tab === 1 && (
            <Paper>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>User</TableCell>
                      <TableCell align="right">Amount</TableCell>
                      <TableCell>Type</TableCell>
                      <TableCell>Date</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(commissionsData?.data?.commissions || []).map((c: any) => (
                      <TableRow key={c._id} hover>
                        <TableCell>
                          <Typography variant="body2">{c.user?.username}</Typography>
                          <Typography variant="caption" color="textSecondary">{c.user?.email}</Typography>
                        </TableCell>
                        <TableCell align="right" sx={{ color: 'success.main' }}>{fmt(c.amount)}</TableCell>
                        <TableCell><Chip label={c.type || 'referral'} size="small" /></TableCell>
                        <TableCell>{new Date(c.created_at).toLocaleDateString()}</TableCell>
                      </TableRow>
                    ))}
                    {!(commissionsData?.data?.commissions?.length) && (
                      <TableRow><TableCell colSpan={4} align="center">No commissions found</TableCell></TableRow>
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </Paper>
          )}

          {/* Commission Rate Dialog */}
          <Dialog open={commissionDialog} onClose={() => setCommissionDialog(false)} maxWidth="xs" fullWidth>
            <DialogTitle>Set Referral Commission Rate</DialogTitle>
            <DialogContent>
              <TextField
                fullWidth sx={{ mt: 1 }} label="Commission Rate (%)" type="number"
                value={commissionRate} onChange={e => setCommissionRate(e.target.value)}
                inputProps={{ min: 0, max: 100, step: 0.1 }}
                helperText="Percentage of referred user's first deposit"
              />
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setCommissionDialog(false)}>Cancel</Button>
              <Button variant="contained" disabled={!commissionRate || updateCommissionMutation.isPending}
                onClick={() => updateCommissionMutation.mutate(parseFloat(commissionRate))}>
                {updateCommissionMutation.isPending ? <CircularProgress size={20} /> : 'Save'}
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
