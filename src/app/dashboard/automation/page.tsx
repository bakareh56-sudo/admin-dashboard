'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import {
  Box, Paper, Typography, Grid, Card, CardContent, Button, CircularProgress,
  Alert, Snackbar, Chip, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, TablePagination,
} from '@mui/material'
import { Play, Clock, CheckCircle, AlertTriangle } from 'lucide-react'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'

const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1' })
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('admin_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

const fmt = (n: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n || 0)

const cronJobs = [
  { id: 'roi_payout', name: 'ROI Daily Earnings Payout', schedule: 'Every day at midnight', endpoint: '/admin/cron/roi-payout' },
  { id: 'reconciliation', name: 'Balance Reconciliation', schedule: 'Every day at 2 AM', endpoint: '/admin/reconciliation/run' },
  { id: 'investment_completion', name: 'Investment Completion Check', schedule: 'Every hour', endpoint: '/admin/cron/investment-completion' },
  { id: 'system_checks', name: 'System Health Checks', schedule: 'Every 5 minutes', endpoint: '/admin/cron/system-checks' },
]

export default function AutomationPage() {
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' })
  const [page, setPage] = useState(0)
  const [limit] = useState(20)
  const queryClient = useQueryClient()

  const { data: roiStats } = useQuery({
    queryKey: ['roi-stats'],
    // ✅ FIX #7 — Use correct endpoint /admin/investments (not /admin/investments/stats/roi)
    queryFn: () => api.get('/admin/investments?limit=1').then(r => r.data),
    refetchInterval: 60000,
  })

  const { data: payoutLogs, isLoading } = useQuery({
    queryKey: ['payout-logs', page, limit],
    queryFn: () => api.get('/admin/logs/payouts', { params: { page: page + 1, limit } }).then(r => r.data),
    refetchInterval: 30000,
  })

  const triggerMutation = useMutation({
    mutationFn: (endpoint: string) => api.post(endpoint),
    onSuccess: (_, endpoint) => {
      queryClient.invalidateQueries({ queryKey: ['roi-stats'] })
      queryClient.invalidateQueries({ queryKey: ['payout-logs'] })
      setSnackbar({ open: true, message: 'Job triggered successfully', severity: 'success' })
    },
    onError: (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Failed to trigger job', severity: 'error' }),
  })

  const stats = roiStats?.data?.stats || roiStats?.stats || {}

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ p: 3 }}>
          <Typography variant="h4" gutterBottom>Automation Engine</Typography>

          {/* ROI Stats */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {[
              { label: 'Active Investments', value: stats.activeInvestments || 0, color: 'success.main' },
              { label: 'Total ROI Paid (All Time)', value: fmt(stats.totalRoiPaid || 0), color: 'primary.main' },
              { label: 'Pending ROI Payouts', value: stats.pendingPayouts || 0, color: 'warning.main' },
              { label: 'ROI Liabilities', value: fmt(stats.roiLiabilities || 0), color: 'error.main' },
            ].map(s => (
              <Grid item xs={12} sm={6} md={3} key={s.label}>
                <Card>
                  <CardContent>
                    <Typography color="textSecondary" variant="body2">{s.label}</Typography>
                    <Typography variant="h6" color={s.color}>{s.value}</Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>

          {/* Cron Jobs */}
          <Paper sx={{ p: 2, mb: 3 }}>
            <Typography variant="h6" gutterBottom>Scheduled Jobs</Typography>
            <Grid container spacing={2}>
              {cronJobs.map(job => (
                <Grid item xs={12} md={6} key={job.id}>
                  <Card variant="outlined">
                    <CardContent sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Box>
                        <Typography variant="body1" fontWeight="medium">{job.name}</Typography>
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.5 }}>
                          <Clock size={14} />
                          <Typography variant="caption" color="textSecondary">{job.schedule}</Typography>
                        </Box>
                      </Box>
                      <Button
                        size="small"
                        variant="outlined"
                        startIcon={triggerMutation.isPending ? <CircularProgress size={14} /> : <Play size={14} />}
                        disabled={triggerMutation.isPending}
                        onClick={() => triggerMutation.mutate(job.endpoint)}
                      >
                        Run Now
                      </Button>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Paper>

          {/* Payout Logs */}
          <Paper>
            <Box sx={{ p: 2 }}>
              <Typography variant="h6">ROI Payout Logs</Typography>
            </Box>
            {isLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box>
            ) : (
              <>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>User</TableCell>
                        <TableCell>Investment</TableCell>
                        <TableCell align="right">Amount</TableCell>
                        <TableCell>Day</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell>Date</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {(payoutLogs?.data?.logs || []).map((log: any) => (
                        <TableRow key={log._id} hover>
                          <TableCell>
                            <Typography variant="caption">{log.user?.email || log.user_id}</Typography>
                          </TableCell>
                          <TableCell>
                            <Typography variant="caption" fontFamily="monospace">{log.meta?.investment_id}</Typography>
                          </TableCell>
                          <TableCell align="right" sx={{ color: 'success.main' }}>{fmt(log.amount)}</TableCell>
                          <TableCell>Day {log.meta?.day}</TableCell>
                          <TableCell>
                            <Chip label={log.status} color={log.status === 'completed' ? 'success' : 'warning'} size="small" />
                          </TableCell>
                          <TableCell>{new Date(log.created_at).toLocaleString()}</TableCell>
                        </TableRow>
                      ))}
                      {!(payoutLogs?.data?.logs?.length) && (
                        <TableRow><TableCell colSpan={6} align="center">No payout logs found</TableCell></TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
                <TablePagination
                  component="div"
                  count={payoutLogs?.data?.pagination?.total || 0}
                  page={page}
                  onPageChange={(_, p) => setPage(p)}
                  rowsPerPage={limit}
                  onRowsPerPageChange={() => {}}
                />
              </>
            )}
          </Paper>

          <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>
            <Alert severity={snackbar.severity} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>{snackbar.message}</Alert>
          </Snackbar>
        </Box>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
