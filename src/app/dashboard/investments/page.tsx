'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import {
  Box, Paper, Typography, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, Button, Dialog, DialogTitle, DialogContent,
  DialogActions, CircularProgress, Alert, Grid, Card, CardContent,
  TablePagination, FormControl, InputLabel, Select, MenuItem, LinearProgress,
  Tabs, Tab, Snackbar,
} from '@mui/material'
import { Eye, TrendingUp, Download, BarChart2 } from 'lucide-react'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'

interface Investment {
  _id: string
  user_id: string
  plan_id: string
  principal_amount: number
  total_earned: number
  days_elapsed: number
  total_days: number
  status: 'active' | 'completed' | 'cancelled'
  next_earning_at: string
  created_at: string
  user?: { email: string; username: string; _id: string }
  plan?: { name: string; daily_profit_percentage: number }
}

const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1' })
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('admin_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

const fmt = (n: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n || 0)

function TabPanel({ children, value, index }: any) {
  return value === index ? <Box sx={{ pt: 2 }}>{children}</Box> : null
}

export default function InvestmentsPage() {
  const [mainTab, setMainTab] = useState(0)
  const [analyticsTab, setAnalyticsTab] = useState(0)
  const [page, setPage] = useState(0)
  const [limit, setLimit] = useState(10)
  const [filterStatus, setFilterStatus] = useState('active')
  const [selected, setSelected] = useState<Investment | null>(null)
  const [portfolioDialog, setPortfolioDialog] = useState<{ open: boolean; userId: string; username: string }>({ open: false, userId: '', username: '' })
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' })

  const { data, isLoading, error } = useQuery({
    queryKey: ['admin-investments', page, limit, filterStatus],
    queryFn: () => api.get('/admin/investments', { params: { page: page + 1, limit, status: filterStatus || undefined } }).then(r => r.data),
    refetchInterval: 30000,
  })

  const { data: roiData, isLoading: roiLoading } = useQuery({
    queryKey: ['investments-roi-stats'],
    queryFn: () => api.get('/admin/investments/stats/roi').then(r => r.data),
    enabled: mainTab === 1 && analyticsTab === 0,
  })

  const { data: liabilitiesData, isLoading: liabilitiesLoading } = useQuery({
    queryKey: ['investments-liabilities'],
    queryFn: () => api.get('/admin/investments/stats/liabilities').then(r => r.data),
    enabled: mainTab === 1 && analyticsTab === 1,
  })

  const { data: performanceData, isLoading: performanceLoading } = useQuery({
    queryKey: ['investments-performance'],
    queryFn: () => api.get('/admin/investments/stats/performance').then(r => r.data),
    enabled: mainTab === 1 && analyticsTab === 2,
  })

  const { data: portfolioData, isLoading: portfolioLoading } = useQuery({
    queryKey: ['user-portfolio', portfolioDialog.userId],
    queryFn: () => api.get(`/admin/investments/user/${portfolioDialog.userId}/portfolio`).then(r => r.data),
    enabled: portfolioDialog.open && !!portfolioDialog.userId,
  })

  const stats = data?.stats || {}
  const investments: Investment[] = data?.data?.investments || []
  const progressPct = (inv: Investment) => Math.min(100, Math.round((inv.days_elapsed / inv.total_days) * 100))

  const exportCSV = async () => {
    try {
      const res = await api.get('/admin/investments/export/data', { responseType: 'blob' })
      const url = URL.createObjectURL(new Blob([res.data], { type: 'text/csv' }))
      const a = document.createElement('a')
      a.href = url; a.download = `investments-${new Date().toISOString().slice(0, 10)}.csv`; a.click()
      URL.revokeObjectURL(url)
    } catch { setSnackbar({ open: true, message: 'Export failed', severity: 'error' }) }
  }

  const roi = roiData?.data || {}
  const liabilities = liabilitiesData?.data || {}
  const performance = performanceData?.data || {}
  const portfolio = portfolioData?.data || {}

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="h4">Investments Tracking</Typography>
            <Button variant="outlined" startIcon={<Download size={16} />} onClick={exportCSV}>Export CSV</Button>
          </Box>

          <Grid container spacing={2} sx={{ mb: 3 }}>
            {[
              { label: 'Active Investments', value: stats.active || 0, color: 'success.main' },
              { label: 'Total Principal', value: fmt(stats.totalPrincipal || 0), color: 'text.primary' },
              { label: 'Total Earned (ROI)', value: fmt(stats.totalEarned || 0), color: 'primary.main' },
              { label: 'ROI Liabilities', value: fmt(stats.roiLiabilities || 0), color: 'warning.main' },
            ].map(s => (
              <Grid item xs={12} sm={6} md={3} key={s.label}>
                <Card><CardContent>
                  <Typography color="textSecondary" variant="body2">{s.label}</Typography>
                  <Typography variant="h6" color={s.color}>{s.value}</Typography>
                </CardContent></Card>
              </Grid>
            ))}
          </Grid>

          <Paper sx={{ mb: 2 }}>
            <Tabs value={mainTab} onChange={(_, v) => setMainTab(v)}>
              <Tab label="Investments" />
              <Tab label="Analytics" icon={<BarChart2 size={16} />} iconPosition="start" />
            </Tabs>
          </Paper>

          <TabPanel value={mainTab} index={0}>
            <Paper sx={{ p: 2, mb: 2 }}>
              <FormControl size="small" sx={{ minWidth: 160 }}>
                <InputLabel>Status</InputLabel>
                <Select value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(0) }} label="Status">
                  <MenuItem value="">All</MenuItem>
                  <MenuItem value="active">Active</MenuItem>
                  <MenuItem value="completed">Completed</MenuItem>
                  <MenuItem value="cancelled">Cancelled</MenuItem>
                </Select>
              </FormControl>
            </Paper>
            <Paper>
              {isLoading ? <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box>
                : error ? <Box sx={{ p: 3 }}><Alert severity="error">Failed to load investments</Alert></Box>
                : (
                  <>
                    <TableContainer>
                      <Table>
                        <TableHead>
                          <TableRow>
                            <TableCell>User</TableCell><TableCell>Plan</TableCell>
                            <TableCell align="right">Principal</TableCell><TableCell align="right">Earned</TableCell>
                            <TableCell>Progress</TableCell><TableCell>Status</TableCell>
                            <TableCell>Next ROI</TableCell><TableCell>Actions</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {investments.map(inv => (
                            <TableRow key={inv._id} hover>
                              <TableCell>
                                <Typography variant="body2">{inv.user?.username || 'Unknown'}</Typography>
                                <Typography variant="caption" color="textSecondary">{inv.user?.email}</Typography>
                              </TableCell>
                              <TableCell>
                                <Typography variant="body2">{inv.plan?.name || 'N/A'}</Typography>
                                <Typography variant="caption" color="textSecondary">{inv.plan?.daily_profit_percentage}%/day</Typography>
                              </TableCell>
                              <TableCell align="right">{fmt(inv.principal_amount)}</TableCell>
                              <TableCell align="right" sx={{ color: 'success.main' }}>{fmt(inv.total_earned)}</TableCell>
                              <TableCell sx={{ minWidth: 140 }}>
                                <Typography variant="caption">{inv.days_elapsed}/{inv.total_days} days</Typography>
                                <LinearProgress variant="determinate" value={progressPct(inv)} sx={{ mt: 0.5 }} />
                              </TableCell>
                              <TableCell>
                                <Chip label={inv.status.toUpperCase()}
                                  color={inv.status === 'active' ? 'success' : inv.status === 'completed' ? 'primary' : 'default'} size="small" />
                              </TableCell>
                              <TableCell>
                                <Typography variant="caption">
                                  {inv.status === 'active' ? new Date(inv.next_earning_at).toLocaleString() : '—'}
                                </Typography>
                              </TableCell>
                              <TableCell>
                                <Box sx={{ display: 'flex', gap: 0.5 }}>
                                  <Button size="small" variant="outlined" startIcon={<Eye size={14} />} onClick={() => setSelected(inv)}>View</Button>
                                  {inv.user?._id && (
                                    <Button size="small" variant="outlined" color="secondary" startIcon={<TrendingUp size={14} />}
                                      onClick={() => setPortfolioDialog({ open: true, userId: inv.user!._id, username: inv.user!.username })}>
                                      Portfolio
                                    </Button>
                                  )}
                                </Box>
                              </TableCell>
                            </TableRow>
                          ))}
                          {!investments.length && <TableRow><TableCell colSpan={8} align="center">No investments found</TableCell></TableRow>}
                        </TableBody>
                      </Table>
                    </TableContainer>
                    <TablePagination component="div" count={data?.data?.pagination?.total || 0}
                      page={page} onPageChange={(_, p) => setPage(p)} rowsPerPage={limit}
                      onRowsPerPageChange={e => { setLimit(parseInt(e.target.value)); setPage(0) }} />
                  </>
                )}
            </Paper>
          </TabPanel>

          <TabPanel value={mainTab} index={1}>
            <Paper sx={{ mb: 2 }}>
              <Tabs value={analyticsTab} onChange={(_, v) => setAnalyticsTab(v)}>
                <Tab label="ROI Stats" /><Tab label="Liabilities" /><Tab label="Performance" />
              </Tabs>
            </Paper>
            {analyticsTab === 0 && (roiLoading ? <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box> : (
              <Grid container spacing={2}>
                {[
                  { label: 'Total ROI Paid', value: fmt(roi.totalRoiPaid || 0) },
                  { label: 'ROI This Month', value: fmt(roi.roiThisMonth || 0) },
                  { label: 'ROI This Week', value: fmt(roi.roiThisWeek || 0) },
                  { label: 'Avg Daily ROI', value: fmt(roi.avgDailyRoi || 0) },
                  { label: 'Active Investors', value: roi.activeInvestors || 0 },
                  { label: 'Avg ROI Rate', value: `${roi.avgRoiRate || 0}%` },
                ].map(s => (
                  <Grid item xs={12} sm={6} md={4} key={s.label}>
                    <Card><CardContent>
                      <Typography color="textSecondary" variant="body2">{s.label}</Typography>
                      <Typography variant="h6">{s.value}</Typography>
                    </CardContent></Card>
                  </Grid>
                ))}
              </Grid>
            ))}
            {analyticsTab === 1 && (liabilitiesLoading ? <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box> : (
              <Grid container spacing={2}>
                {[
                  { label: 'Total Liabilities', value: fmt(liabilities.totalLiabilities || 0), color: 'error.main' },
                  { label: 'Pending ROI Payouts', value: fmt(liabilities.pendingRoiPayouts || 0), color: 'warning.main' },
                  { label: 'Principal at Risk', value: fmt(liabilities.principalAtRisk || 0), color: 'warning.main' },
                  { label: 'Projected 30-day ROI', value: fmt(liabilities.projected30DayRoi || 0), color: 'info.main' },
                  { label: 'Maturity This Week', value: fmt(liabilities.maturityThisWeek || 0), color: 'text.primary' },
                  { label: 'Maturity This Month', value: fmt(liabilities.maturityThisMonth || 0), color: 'text.primary' },
                ].map(s => (
                  <Grid item xs={12} sm={6} md={4} key={s.label}>
                    <Card><CardContent>
                      <Typography color="textSecondary" variant="body2">{s.label}</Typography>
                      <Typography variant="h6" color={s.color}>{s.value}</Typography>
                    </CardContent></Card>
                  </Grid>
                ))}
              </Grid>
            ))}
            {analyticsTab === 2 && (performanceLoading ? <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box> : (
              <Grid container spacing={2}>
                {[
                  { label: 'Total Investments', value: performance.totalInvestments || 0 },
                  { label: 'Completion Rate', value: `${performance.completionRate || 0}%` },
                  { label: 'Avg Investment Size', value: fmt(performance.avgInvestmentSize || 0) },
                  { label: 'Total Volume', value: fmt(performance.totalVolume || 0) },
                  { label: 'New This Month', value: performance.newThisMonth || 0 },
                  { label: 'Cancelled Rate', value: `${performance.cancelledRate || 0}%` },
                ].map(s => (
                  <Grid item xs={12} sm={6} md={4} key={s.label}>
                    <Card><CardContent>
                      <Typography color="textSecondary" variant="body2">{s.label}</Typography>
                      <Typography variant="h6">{s.value}</Typography>
                    </CardContent></Card>
                  </Grid>
                ))}
              </Grid>
            ))}
          </TabPanel>

          {/* Detail Dialog */}
          <Dialog open={!!selected} onClose={() => setSelected(null)} maxWidth="sm" fullWidth>
            <DialogTitle>Investment Details</DialogTitle>
            <DialogContent>
              {selected && (
                <Grid container spacing={2} sx={{ pt: 1 }}>
                  <Grid item xs={6}><Typography variant="subtitle2">User</Typography><Typography>{selected.user?.email}</Typography></Grid>
                  <Grid item xs={6}><Typography variant="subtitle2">Plan</Typography><Typography>{selected.plan?.name}</Typography></Grid>
                  <Grid item xs={6}><Typography variant="subtitle2">Principal</Typography><Typography>{fmt(selected.principal_amount)}</Typography></Grid>
                  <Grid item xs={6}><Typography variant="subtitle2">Total Earned</Typography><Typography color="success.main">{fmt(selected.total_earned)}</Typography></Grid>
                  <Grid item xs={6}><Typography variant="subtitle2">Days Elapsed</Typography><Typography>{selected.days_elapsed} / {selected.total_days}</Typography></Grid>
                  <Grid item xs={6}><Typography variant="subtitle2">Daily ROI</Typography><Typography>{selected.plan?.daily_profit_percentage}%</Typography></Grid>
                  <Grid item xs={6}><Typography variant="subtitle2">Status</Typography>
                    <Chip label={selected.status.toUpperCase()} color={selected.status === 'active' ? 'success' : 'default'} size="small" />
                  </Grid>
                  <Grid item xs={6}><Typography variant="subtitle2">Started</Typography><Typography>{new Date(selected.created_at).toLocaleDateString()}</Typography></Grid>
                  <Grid item xs={12}>
                    <Typography variant="subtitle2" gutterBottom>Progress</Typography>
                    <LinearProgress variant="determinate" value={progressPct(selected)} sx={{ height: 8, borderRadius: 4 }} />
                    <Typography variant="caption">{progressPct(selected)}% complete</Typography>
                  </Grid>
                </Grid>
              )}
            </DialogContent>
            <DialogActions><Button onClick={() => setSelected(null)}>Close</Button></DialogActions>
          </Dialog>

          {/* Portfolio Dialog */}
          <Dialog open={portfolioDialog.open} onClose={() => setPortfolioDialog(d => ({ ...d, open: false }))} maxWidth="md" fullWidth>
            <DialogTitle>Portfolio — {portfolioDialog.username}</DialogTitle>
            <DialogContent>
              {portfolioLoading ? <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box> : (
                <>
                  <Grid container spacing={2} sx={{ mb: 2, pt: 1 }}>
                    {[
                      { label: 'Total Invested', value: fmt(portfolio.totalInvested || 0) },
                      { label: 'Total Earned', value: fmt(portfolio.totalEarned || 0) },
                      { label: 'Active Plans', value: portfolio.activePlans || 0 },
                      { label: 'Completed Plans', value: portfolio.completedPlans || 0 },
                    ].map(s => (
                      <Grid item xs={6} sm={3} key={s.label}>
                        <Card variant="outlined"><CardContent sx={{ py: 1 }}>
                          <Typography variant="caption" color="textSecondary">{s.label}</Typography>
                          <Typography variant="h6">{s.value}</Typography>
                        </CardContent></Card>
                      </Grid>
                    ))}
                  </Grid>
                  <TableContainer component={Paper} variant="outlined">
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Plan</TableCell><TableCell align="right">Principal</TableCell>
                          <TableCell align="right">Earned</TableCell><TableCell>Status</TableCell><TableCell>Started</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {(portfolio.investments || []).map((inv: any) => (
                          <TableRow key={inv._id} hover>
                            <TableCell>{inv.plan?.name || 'N/A'}</TableCell>
                            <TableCell align="right">{fmt(inv.principal_amount)}</TableCell>
                            <TableCell align="right" sx={{ color: 'success.main' }}>{fmt(inv.total_earned)}</TableCell>
                            <TableCell><Chip label={inv.status} size="small"
                              color={inv.status === 'active' ? 'success' : inv.status === 'completed' ? 'primary' : 'default'} /></TableCell>
                            <TableCell>{new Date(inv.created_at).toLocaleDateString()}</TableCell>
                          </TableRow>
                        ))}
                        {!(portfolio.investments || []).length && <TableRow><TableCell colSpan={5} align="center">No investments</TableCell></TableRow>}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </>
              )}
            </DialogContent>
            <DialogActions><Button onClick={() => setPortfolioDialog(d => ({ ...d, open: false }))}>Close</Button></DialogActions>
          </Dialog>

          <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>
            <Alert severity={snackbar.severity} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>{snackbar.message}</Alert>
          </Snackbar>
        </Box>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
