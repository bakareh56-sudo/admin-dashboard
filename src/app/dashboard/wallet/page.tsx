'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import {
  Box, Paper, Typography, Grid, Card, CardContent, Button, TextField,
  Dialog, DialogTitle, DialogContent, DialogActions, CircularProgress,
  Alert, Snackbar, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Chip, FormControl, InputLabel, Select, MenuItem, TablePagination, Divider,
} from '@mui/material'
import { Search, ArrowUpCircle, ArrowDownCircle, RefreshCw } from 'lucide-react'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'

const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1' })
api.interceptors.request.use(cfg => { const t = localStorage.getItem('admin_token'); if (t) cfg.headers.Authorization = `Bearer ${t}`; return cfg })

const fmt = (n: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n || 0)

export default function WalletPage() {
  const [userId, setUserId] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [txPage, setTxPage] = useState(0)
  const [dialog, setDialog] = useState<'transfer' | 'credit' | 'debit' | null>(null)
  const [form, setForm] = useState({ fromType: 'main', toType: 'profit', amount: '', reason: '', balanceType: 'main' })
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' })
  const qc = useQueryClient()

  const { data: statsData } = useQuery({
    queryKey: ['wallet-platform-stats'],
    queryFn: () => api.get('/admin/wallet/stats').then(r => r.data),
    refetchInterval: 60000,
  })

  const { data: walletData, isLoading: walletLoading } = useQuery({
    queryKey: ['wallet-user', userId],
    queryFn: () => api.get('/admin/wallet/breakdown', { params: { userId } }).then(r => r.data),
    enabled: !!userId,
  })

  const { data: txData, isLoading: txLoading } = useQuery({
    queryKey: ['wallet-tx', userId, txPage],
    queryFn: () => api.get('/admin/wallet/transactions', { params: { userId, page: txPage + 1, limit: 20 } }).then(r => r.data),
    enabled: !!userId,
  })

  const onSuccess = (msg: string) => { qc.invalidateQueries({ queryKey: ['wallet-user', userId] }); qc.invalidateQueries({ queryKey: ['wallet-tx', userId] }); setSnackbar({ open: true, message: msg, severity: 'success' }); setDialog(null) }
  const onError = (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Failed', severity: 'error' })

  const transferMut = useMutation({
    mutationFn: () => api.post('/admin/wallet/transfer-balance', { userId, fromType: form.fromType, toType: form.toType, amount: parseFloat(form.amount), reason: form.reason }),
    onSuccess: () => onSuccess('Balance transferred'), onError,
  })

  const creditMut = useMutation({
    mutationFn: () => api.patch(`/admin/users/${userId}/balance`, { amount: parseFloat(form.amount), type: 'credit', reason: form.reason }),
    onSuccess: () => onSuccess('Balance credited'), onError,
  })

  const debitMut = useMutation({
    mutationFn: () => api.patch(`/admin/users/${userId}/balance`, { amount: parseFloat(form.amount), type: 'debit', reason: form.reason }),
    onSuccess: () => onSuccess('Balance debited'), onError,
  })

  const wallet = walletData?.data
  const stats = statsData?.data
  const txs = txData?.data?.transactions || txData?.data || []

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ p: 3 }}>
          <Typography variant="h4" gutterBottom>Wallet Management</Typography>

          {/* Platform Stats */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {[
              { label: 'Total Main Balance', value: fmt(stats?.totalMainBalance) },
              { label: 'Total Profit Balance', value: fmt(stats?.totalProfitBalance) },
              { label: 'Total Bonus Balance', value: fmt(stats?.totalBonusBalance) },
              { label: 'Total Deposited', value: fmt(stats?.totalDeposited) },
              { label: 'Total Withdrawn', value: fmt(stats?.totalWithdrawn) },
              { label: 'Total Profit Paid', value: fmt(stats?.totalProfitDistributed) },
            ].map(s => (
              <Grid item xs={6} md={2} key={s.label}>
                <Card><CardContent sx={{ p: 1.5 }}>
                  <Typography variant="caption" color="textSecondary">{s.label}</Typography>
                  <Typography variant="body1" fontWeight="bold">{s.value}</Typography>
                </CardContent></Card>
              </Grid>
            ))}
          </Grid>

          {/* User Search */}
          <Paper sx={{ p: 2, mb: 3 }}>
            <Typography variant="h6" gutterBottom>User Wallet Lookup</Typography>
            <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
              <TextField fullWidth size="small" label="User ID or Email" value={searchInput} onChange={e => setSearchInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && setUserId(searchInput)} />
              <Button variant="contained" startIcon={<Search size={16} />} onClick={() => setUserId(searchInput)}>Search</Button>
            </Box>

            {walletLoading && <CircularProgress size={24} />}

            {wallet && (
              <>
                <Grid container spacing={2} sx={{ mb: 2 }}>
                  {[
                    { label: 'Main Balance', value: fmt(wallet.mainBalance), color: 'primary.main' },
                    { label: 'Profit Balance', value: fmt(wallet.profitBalance), color: 'success.main' },
                    { label: 'Bonus Balance', value: fmt(wallet.bonusBalance), color: 'warning.main' },
                    { label: 'Reserved', value: fmt(wallet.reservedBalance), color: 'text.secondary' },
                    { label: 'Total Deposited', value: fmt(wallet.totalDeposited), color: 'text.primary' },
                    { label: 'Total Withdrawn', value: fmt(wallet.totalWithdrawn), color: 'text.primary' },
                  ].map(s => (
                    <Grid item xs={6} md={2} key={s.label}>
                      <Card variant="outlined"><CardContent sx={{ p: 1.5 }}>
                        <Typography variant="caption" color="textSecondary">{s.label}</Typography>
                        <Typography variant="body1" color={s.color} fontWeight="bold">{s.value}</Typography>
                      </CardContent></Card>
                    </Grid>
                  ))}
                </Grid>

                <Box sx={{ display: 'flex', gap: 1, mb: 2 }}>
                  <Button variant="contained" color="success" startIcon={<ArrowUpCircle size={16} />} onClick={() => setDialog('credit')}>Credit Balance</Button>
                  <Button variant="contained" color="error" startIcon={<ArrowDownCircle size={16} />} onClick={() => setDialog('debit')}>Debit Balance</Button>
                  <Button variant="outlined" startIcon={<RefreshCw size={16} />} onClick={() => setDialog('transfer')}>Transfer Between Balances</Button>
                </Box>

                <Divider sx={{ mb: 2 }} />
                <Typography variant="h6" gutterBottom>Transaction History</Typography>
                {txLoading ? <CircularProgress size={24} /> : (
                  <>
                    <TableContainer>
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell>Type</TableCell>
                            <TableCell align="right">Amount</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell>Description</TableCell>
                            <TableCell>Date</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {txs.map((tx: any) => (
                            <TableRow key={tx._id} hover>
                              <TableCell><Chip label={tx.type} size="small" /></TableCell>
                              <TableCell align="right" sx={{ color: ['deposit', 'earning', 'referral_bonus'].includes(tx.type) ? 'success.main' : 'error.main' }}>
                                {fmt(tx.amount)}
                              </TableCell>
                              <TableCell><Chip label={tx.status} size="small" color={tx.status === 'completed' ? 'success' : 'warning'} /></TableCell>
                              <TableCell><Typography variant="caption">{JSON.stringify(tx.meta || {}).slice(0, 60)}</Typography></TableCell>
                              <TableCell><Typography variant="caption">{new Date(tx.created_at).toLocaleString()}</Typography></TableCell>
                            </TableRow>
                          ))}
                          {!txs.length && <TableRow><TableCell colSpan={5} align="center">No transactions</TableCell></TableRow>}
                        </TableBody>
                      </Table>
                    </TableContainer>
                    <TablePagination component="div" count={txData?.data?.pagination?.total || 0}
                      page={txPage} onPageChange={(_, p) => setTxPage(p)} rowsPerPage={20} onRowsPerPageChange={() => {}} />
                  </>
                )}
              </>
            )}
          </Paper>

          {/* Credit Dialog */}
          <Dialog open={dialog === 'credit'} onClose={() => setDialog(null)} maxWidth="xs" fullWidth>
            <DialogTitle>Credit User Balance</DialogTitle>
            <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
              <TextField label="Amount" type="number" fullWidth value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
              <TextField label="Reason" fullWidth value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} />
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setDialog(null)}>Cancel</Button>
              <Button variant="contained" color="success" disabled={!form.amount || creditMut.isPending} onClick={() => creditMut.mutate()}>
                {creditMut.isPending ? <CircularProgress size={20} /> : 'Credit'}
              </Button>
            </DialogActions>
          </Dialog>

          {/* Debit Dialog */}
          <Dialog open={dialog === 'debit'} onClose={() => setDialog(null)} maxWidth="xs" fullWidth>
            <DialogTitle>Debit User Balance</DialogTitle>
            <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
              <TextField label="Amount" type="number" fullWidth value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
              <TextField label="Reason" fullWidth value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} />
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setDialog(null)}>Cancel</Button>
              <Button variant="contained" color="error" disabled={!form.amount || debitMut.isPending} onClick={() => debitMut.mutate()}>
                {debitMut.isPending ? <CircularProgress size={20} /> : 'Debit'}
              </Button>
            </DialogActions>
          </Dialog>

          {/* Transfer Dialog */}
          <Dialog open={dialog === 'transfer'} onClose={() => setDialog(null)} maxWidth="xs" fullWidth>
            <DialogTitle>Transfer Between Balances</DialogTitle>
            <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
              <FormControl fullWidth size="small">
                <InputLabel>From</InputLabel>
                <Select value={form.fromType} onChange={e => setForm(f => ({ ...f, fromType: e.target.value }))} label="From">
                  {['main', 'profit', 'bonus'].map(t => <MenuItem key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</MenuItem>)}
                </Select>
              </FormControl>
              <FormControl fullWidth size="small">
                <InputLabel>To</InputLabel>
                <Select value={form.toType} onChange={e => setForm(f => ({ ...f, toType: e.target.value }))} label="To">
                  {['main', 'profit', 'bonus'].map(t => <MenuItem key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</MenuItem>)}
                </Select>
              </FormControl>
              <TextField label="Amount" type="number" fullWidth value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
              <TextField label="Reason" fullWidth value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} />
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setDialog(null)}>Cancel</Button>
              <Button variant="contained" disabled={!form.amount || transferMut.isPending} onClick={() => transferMut.mutate()}>
                {transferMut.isPending ? <CircularProgress size={20} /> : 'Transfer'}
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
