'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import {
  Box, Paper, TextField, Button, Grid, Card, CardContent, Typography,
  CircularProgress, Chip, TablePagination, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, MenuItem, Select, FormControl, InputLabel,
  Dialog, DialogTitle, DialogContent, DialogActions, IconButton, Tooltip,
  Snackbar, Alert,
} from '@mui/material'
import { Search, Download, RotateCcw, RefreshCw } from 'lucide-react'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'
import { apiService, Transaction } from '@/services/api'

const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1' })
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('admin_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

type ActionType = 'refund' | 'reverse'

export default function TransactionsPage() {
  const [page, setPage] = useState(0)
  const [limit, setLimit] = useState(10)
  const [search, setSearch] = useState('')
  const [filterType, setFilterType] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [actionDialog, setActionDialog] = useState<{ open: boolean; type: ActionType; tx: Transaction | null }>({ open: false, type: 'refund', tx: null })
  const [reason, setReason] = useState('')
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' })
  const qc = useQueryClient()

  const { data: transactionsData, isLoading, error } = useQuery({
    queryKey: ['admin-transactions', page, limit, search, filterType, filterStatus, dateFrom, dateTo],
    queryFn: () => apiService.getTransactions(page + 1, limit, {
      type: filterType || undefined, status: filterStatus || undefined,
      userId: search || undefined, dateFrom: dateFrom || undefined, dateTo: dateTo || undefined,
    }),
    refetchInterval: 30000,
  })

  const refundMut = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => api.post(`/admin/transactions/${id}/refund`, { reason }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-transactions'] }); setSnackbar({ open: true, message: 'Transaction refunded', severity: 'success' }); closeDialog() },
    onError: (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Refund failed', severity: 'error' }),
  })

  const reverseMut = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => api.post(`/admin/transactions/${id}/reverse`, { reason }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-transactions'] }); setSnackbar({ open: true, message: 'Transaction reversed', severity: 'success' }); closeDialog() },
    onError: (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Reverse failed', severity: 'error' }),
  })

  const openDialog = (type: ActionType, tx: Transaction) => { setReason(''); setActionDialog({ open: true, type, tx }) }
  const closeDialog = () => { setActionDialog({ open: false, type: 'refund', tx: null }); setReason('') }

  const exportCSV = async () => {
    try {
      const res = await api.get('/admin/export/transactions', { responseType: 'blob' })
      const url = URL.createObjectURL(new Blob([res.data], { type: 'text/csv' }))
      const a = document.createElement('a'); a.href = url; a.download = `transactions-${new Date().toISOString().slice(0, 10)}.csv`; a.click()
      URL.revokeObjectURL(url)
    } catch { setSnackbar({ open: true, message: 'Export failed', severity: 'error' }) }
  }

  const getStatusColor = (s: string): any => ({ completed: 'success', pending: 'warning', failed: 'error', cancelled: 'info' }[s] || 'default')
  const getTypeColor = (t: string): any => ({ deposit: 'success', withdrawal: 'warning', investment: 'primary', referral_bonus: 'info' }[t] || 'default')
  const isPending = refundMut.isPending || reverseMut.isPending

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ flexGrow: 1, p: 3 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
            <Typography variant="h4">Transactions</Typography>
            <Button variant="outlined" startIcon={<Download size={18} />} onClick={exportCSV}>Export CSV</Button>
          </Box>

          <Card sx={{ mb: 3, p: 2 }}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Type</InputLabel>
                  <Select value={filterType} label="Type" onChange={e => { setFilterType(e.target.value); setPage(0) }}>
                    <MenuItem value="">All Types</MenuItem>
                    {['deposit', 'withdrawal', 'investment', 'referral_bonus', 'adjustment', 'earning'].map(t => (
                      <MenuItem key={t} value={t}>{t.replace(/_/g, ' ')}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Status</InputLabel>
                  <Select value={filterStatus} label="Status" onChange={e => { setFilterStatus(e.target.value); setPage(0) }}>
                    <MenuItem value="">All Status</MenuItem>
                    {['pending', 'completed', 'failed', 'cancelled'].map(s => (
                      <MenuItem key={s} value={s}>{s}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6} md={2}>
                <TextField type="date" label="From" value={dateFrom} onChange={e => { setDateFrom(e.target.value); setPage(0) }}
                  InputLabelProps={{ shrink: true }} size="small" fullWidth />
              </Grid>
              <Grid item xs={12} sm={6} md={2}>
                <TextField type="date" label="To" value={dateTo} onChange={e => { setDateTo(e.target.value); setPage(0) }}
                  InputLabelProps={{ shrink: true }} size="small" fullWidth />
              </Grid>
              <Grid item xs={12} sm={6} md={4}>
                <TextField placeholder="Search by user ID or reference…" size="small" fullWidth
                  value={search} onChange={e => { setSearch(e.target.value); setPage(0) }}
                  InputProps={{ startAdornment: <Search size={18} style={{ marginRight: 8 }} /> }} />
              </Grid>
            </Grid>
          </Card>

          {error && <Typography color="error" sx={{ mb: 2 }}>Failed to load transactions</Typography>}

          {isLoading ? (
            <Box display="flex" justifyContent="center" alignItems="center" minHeight="300px"><CircularProgress size={60} /></Box>
          ) : (
            <>
              <TableContainer component={Paper}>
                <Table>
                  <TableHead sx={{ backgroundColor: '#f5f5f5' }}>
                    <TableRow>
                      <TableCell><strong>Reference</strong></TableCell>
                      <TableCell><strong>User</strong></TableCell>
                      <TableCell><strong>Type</strong></TableCell>
                      <TableCell align="right"><strong>Amount</strong></TableCell>
                      <TableCell><strong>Status</strong></TableCell>
                      <TableCell><strong>Date</strong></TableCell>
                      <TableCell><strong>Description</strong></TableCell>
                      <TableCell align="center"><strong>Actions</strong></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {(transactionsData?.data?.transactions || transactionsData?.data || []).map((tx: Transaction) => (
                      <TableRow key={tx._id} hover>
                        <TableCell sx={{ fontFamily: 'monospace', fontSize: 12 }}>{tx.reference || (tx as any).meta?.reference || '—'}</TableCell>
                        <TableCell sx={{ fontSize: '0.85rem' }}>{(tx as any).user?.email || tx.user_id || (tx as any).userId}</TableCell>
                        <TableCell>
                          <Chip label={tx.type?.replace(/_/g, ' ').toUpperCase()} size="small" color={getTypeColor(tx.type)} variant="outlined" />
                        </TableCell>
                        <TableCell align="right">
                          <strong>{new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(tx.amount)}</strong>
                        </TableCell>
                        <TableCell><Chip label={tx.status} size="small" color={getStatusColor(tx.status)} /></TableCell>
                        <TableCell>{new Date(tx.created_at || (tx as any).createdAt || '').toLocaleDateString()}</TableCell>
                        <TableCell sx={{ fontSize: '0.85rem', maxWidth: 150 }}>{tx.description || (tx as any).meta?.reason || '—'}</TableCell>
                        <TableCell align="center">
                          {tx.status === 'completed' && (
                            <Box sx={{ display: 'flex', gap: 0.5, justifyContent: 'center' }}>
                              <Tooltip title="Refund">
                                <IconButton size="small" color="warning" onClick={() => openDialog('refund', tx)}>
                                  <RotateCcw size={14} />
                                </IconButton>
                              </Tooltip>
                              <Tooltip title="Reverse">
                                <IconButton size="small" color="error" onClick={() => openDialog('reverse', tx)}>
                                  <RefreshCw size={14} />
                                </IconButton>
                              </Tooltip>
                            </Box>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
              <TablePagination rowsPerPageOptions={[5, 10, 25, 50, 100]} component="div"
                count={transactionsData?.data?.pagination?.total || (transactionsData as any)?.pagination?.total || 0}
                rowsPerPage={limit} page={page}
                onPageChange={(_, p) => setPage(p)}
                onRowsPerPageChange={e => setLimit(parseInt(e.target.value, 10))} />
            </>
          )}

          <Dialog open={actionDialog.open} onClose={closeDialog} maxWidth="xs" fullWidth>
            <DialogTitle>{actionDialog.type === 'refund' ? 'Refund Transaction' : 'Reverse Transaction'}</DialogTitle>
            <DialogContent sx={{ pt: 2 }}>
              <Typography variant="body2" sx={{ mb: 2 }}>
                {actionDialog.type === 'refund'
                  ? 'This will refund the amount back to the user.'
                  : 'This will reverse the transaction. This cannot be undone.'}
              </Typography>
              <Typography variant="caption" color="textSecondary" display="block" sx={{ mb: 1 }}>
                Ref: {actionDialog.tx?.reference || actionDialog.tx?._id}
              </Typography>
              <TextField fullWidth label="Reason (required)" multiline rows={3} value={reason} onChange={e => setReason(e.target.value)} />
            </DialogContent>
            <DialogActions>
              <Button onClick={closeDialog}>Cancel</Button>
              <Button variant="contained" color={actionDialog.type === 'reverse' ? 'error' : 'warning'}
                disabled={!reason.trim() || isPending}
                onClick={() => {
                  if (!actionDialog.tx) return
                  const p = { id: actionDialog.tx._id, reason }
                  actionDialog.type === 'refund' ? refundMut.mutate(p) : reverseMut.mutate(p)
                }}>
                {isPending ? <CircularProgress size={20} /> : `Confirm ${actionDialog.type === 'refund' ? 'Refund' : 'Reverse'}`}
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
