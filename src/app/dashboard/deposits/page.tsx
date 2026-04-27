'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Box,
  Paper,
  TextField,
  Button,
  Grid,
  Card,
  CardContent,
  Typography,
  CircularProgress,
  Chip,
  TablePagination,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  MenuItem,
  Select,
  FormControl,
  InputLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Snackbar,
} from '@mui/material'
import { Search, Filter, CheckCircle, XCircle, Eye, Download } from 'lucide-react'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'
import axios from 'axios'

const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1' })
api.interceptors.request.use((cfg: any) => {
  const t = typeof window !== 'undefined' ? localStorage.getItem('admin_token') : null
  if (t) cfg.headers.Authorization = `Bearer ${t}`
  return cfg
})

// Snackbar severity type fix
type SnackbarSeverity = 'success' | 'error'

interface Payment {
  _id: string
  userId: string
  amount: number
  status: 'pending' | 'success' | 'failed' | 'cancelled'
  reference: string
  created_at: string
  planId?: string
  user?: {
    name: string
    email: string
  }
}

export default function DepositsPage() {
  const [page, setPage] = useState(0)
  const [limit, setLimit] = useState(10)
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null)
  const [actionDialog, setActionDialog] = useState<'approve' | 'reject' | null>(null)
  const [snackbar, setSnackbar] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success'
  })

  const queryClient = useQueryClient()

  // Fetch deposits — use the enhanced deposits endpoint for richer data
  const { data: paymentsData, isLoading, error } = useQuery({
    queryKey: ['admin-payments', page, limit, search, filterStatus, dateFrom, dateTo],
    queryFn: async () => {
      const endpoint = filterStatus === 'pending' ? '/admin/deposits/pending' : '/admin/payments'
      const params: any = { page: page + 1, limit }
      if (filterStatus && filterStatus !== 'pending') params.status = filterStatus
      if (search) params.userId = search
      if (dateFrom) params.dateFrom = dateFrom
      if (dateTo) params.dateTo = dateTo
      const response = await api.get(endpoint, { params })
      return response.data
    },
    refetchInterval: 30000,
  })

  const payments = paymentsData?.data?.deposits || paymentsData?.data?.payments || paymentsData?.payments || paymentsData?.data || []
  const total = paymentsData?.data?.pagination?.total || paymentsData?.pagination?.total || paymentsData?.total || 0

  // Approve deposit mutation
  const approveMutation = useMutation({
    mutationFn: (paymentId: string) => api.post(`/admin/deposits/${paymentId}/approve`).then((r: any) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-payments'] })
      setSnackbar({ open: true, message: 'Deposit approved successfully', severity: 'success' })
      setActionDialog(null)
      setSelectedPayment(null)
    },
    onError: (error: any) => {
      setSnackbar({ open: true, message: error.response?.data?.message || 'Failed to approve', severity: 'error' })
    }
  })

  // Reject deposit mutation
  const rejectMutation = useMutation({
    mutationFn: ({ paymentId, reason }: { paymentId: string; reason: string }) =>
      api.post(`/admin/deposits/${paymentId}/reject`, { reason }).then((r: any) => r.data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-payments'] })
      setSnackbar({ open: true, message: 'Deposit rejected', severity: 'success' })
      setActionDialog(null)
      setSelectedPayment(null)
    },
    onError: (error: any) => {
      setSnackbar({ open: true, message: error.response?.data?.message || 'Failed to reject', severity: 'error' })
    }
  })

  const handleApprove = () => {
    if (selectedPayment) {
      approveMutation.mutate(selectedPayment._id)
    }
  }

  const handleReject = (reason: string) => {
    if (selectedPayment) {
      rejectMutation.mutate({ paymentId: selectedPayment._id, reason })
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success': return 'success'
      case 'pending': return 'warning'
      case 'failed': return 'error'
      case 'cancelled': return 'default'
      default: return 'default'
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('de-DE', {
      style: 'currency',
      currency: 'EUR',
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ p: 3 }}>
          <Typography variant="h4" gutterBottom>
            Deposits Management
          </Typography>

          {/* Filters */}
          <Paper sx={{ p: 2, mb: 2 }}>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={3}>
                <TextField
                  fullWidth
                  label="Search by User ID or Email"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  InputProps={{
                    startAdornment: <Search size={20} />,
                  }}
                />
              </Grid>
              <Grid item xs={12} md={2}>
                <FormControl fullWidth>
                  <InputLabel>Status</InputLabel>
                  <Select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    label="Status"
                  >
                    <MenuItem value="">All</MenuItem>
                    <MenuItem value="pending">Pending</MenuItem>
                    <MenuItem value="success">Success</MenuItem>
                    <MenuItem value="failed">Failed</MenuItem>
                    <MenuItem value="cancelled">Cancelled</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={2}>
                <TextField
                  fullWidth
                  label="From Date"
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={12} md={2}>
                <TextField
                  fullWidth
                  label="To Date"
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={12} md={3}>
                <Button
                  variant="outlined"
                  startIcon={<Download />}
                  onClick={() => {
                    api.get('/admin/export/deposits', { responseType: 'blob' }).then((r: any) => {
                      const url = URL.createObjectURL(new Blob([r.data]))
                      const a = document.createElement('a'); a.href = url; a.download = 'deposits.csv'; a.click()
                    }).catch(() => setSnackbar({ open: true, message: 'Export failed', severity: 'error' }))
                  }}
                >
                  Export CSV
                </Button>
              </Grid>
            </Grid>
          </Paper>

          {/* Stats Cards */}
          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid item xs={12} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Total Deposits
                  </Typography>
                  <Typography variant="h5">
                    {paymentsData?.stats?.total || 0}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Pending Approval
                  </Typography>
                  <Typography variant="h5" color="warning.main">
                    {paymentsData?.stats?.pending || 0}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Successful
                  </Typography>
                  <Typography variant="h5" color="success.main">
                    {paymentsData?.stats?.success || 0}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={3}>
              <Card>
                <CardContent>
                  <Typography color="textSecondary" gutterBottom>
                    Total Amount
                  </Typography>
                  <Typography variant="h5">
                    {formatCurrency(paymentsData?.stats?.totalAmount || 0)}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Payments Table */}
          <Paper>
            {isLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
                <CircularProgress />
              </Box>
            ) : error ? (
              <Box sx={{ p: 4 }}>
                <Alert severity="error">Failed to load payments data</Alert>
              </Box>
            ) : (
              <>
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>User</TableCell>
                        <TableCell>Amount</TableCell>
                        <TableCell>Reference</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell>Date</TableCell>
                        <TableCell>Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {payments.map((payment: Payment) => (
                        <TableRow key={payment._id}>
                          <TableCell>
                            <Box>
                              <Typography variant="body2">
                                {(payment as any).user?.username || (payment as any).user?.name || 'Unknown User'}
                              </Typography>
                              <Typography variant="caption" color="textSecondary">
                                {(payment as any).user?.email || payment.userId}
                              </Typography>
                            </Box>
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" fontWeight="bold">
                              {formatCurrency(payment.amount)}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2" fontFamily="monospace">
                              {payment.reference}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Chip
                              label={payment.status.toUpperCase()}
                              color={getStatusColor(payment.status) as any}
                              size="small"
                            />
                          </TableCell>
                          <TableCell>
                            <Typography variant="body2">
                              {formatDate(payment.created_at)}
                            </Typography>
                          </TableCell>
                          <TableCell>
                            <Box sx={{ display: 'flex', gap: 1 }}>
                              <Button
                                size="small"
                                variant="outlined"
                                startIcon={<Eye />}
                                onClick={() => setSelectedPayment(payment)}
                              >
                                View
                              </Button>
                              {payment.status === 'pending' && (
                                <>
                                  <Button
                                    size="small"
                                    color="success"
                                    variant="contained"
                                    startIcon={<CheckCircle />}
                                    onClick={() => {
                                      setSelectedPayment(payment)
                                      setActionDialog('approve')
                                    }}
                                  >
                                    Approve
                                  </Button>
                                  <Button
                                    size="small"
                                    color="error"
                                    variant="contained"
                                    startIcon={<XCircle />}
                                    onClick={() => {
                                      setSelectedPayment(payment)
                                      setActionDialog('reject')
                                    }}
                                  >
                                    Reject
                                  </Button>
                                </>
                              )}
                            </Box>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
                <TablePagination
                  component="div"
                  count={total}
                  page={page}
                  onPageChange={(_, newPage) => setPage(newPage)}
                  rowsPerPage={limit}
                  onRowsPerPageChange={(e) => {
                    setLimit(parseInt(e.target.value, 10))
                    setPage(0)
                  }}
                />
              </>
            )}
          </Paper>

          {/* Payment Details Dialog */}
          <Dialog open={!!selectedPayment && !actionDialog} onClose={() => setSelectedPayment(null)} maxWidth="md" fullWidth>
            <DialogTitle>Payment Details</DialogTitle>
            <DialogContent>
              {selectedPayment && (
                <Box sx={{ pt: 2 }}>
                  <Grid container spacing={2}>
                    <Grid item xs={12} md={6}>
                      <Typography variant="subtitle2">User ID</Typography>
                      <Typography>{selectedPayment.userId}</Typography>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <Typography variant="subtitle2">Amount</Typography>
                      <Typography variant="h6">{formatCurrency(selectedPayment.amount)}</Typography>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <Typography variant="subtitle2">Reference</Typography>
                      <Typography fontFamily="monospace">{selectedPayment.reference}</Typography>
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <Typography variant="subtitle2">Status</Typography>
                      <Chip
                        label={selectedPayment.status.toUpperCase()}
                        color={getStatusColor(selectedPayment.status) as any}
                      />
                    </Grid>
                    <Grid item xs={12} md={6}>
                      <Typography variant="subtitle2">Date Created</Typography>
                      <Typography>{formatDate(selectedPayment.created_at)}</Typography>
                    </Grid>
                    {selectedPayment.planId && (
                      <Grid item xs={12} md={6}>
                        <Typography variant="subtitle2">Plan ID</Typography>
                        <Typography>{selectedPayment.planId}</Typography>
                      </Grid>
                    )}
                  </Grid>
                </Box>
              )}
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setSelectedPayment(null)}>Close</Button>
            </DialogActions>
          </Dialog>

          {/* Approve/Reject Dialog */}
          <Dialog open={!!actionDialog} onClose={() => setActionDialog(null)} maxWidth="sm" fullWidth>
            <DialogTitle>
              {actionDialog === 'approve' ? 'Approve Payment' : 'Reject Payment'}
            </DialogTitle>
            <DialogContent>
              <Box sx={{ pt: 2 }}>
                <Typography>
                  Are you sure you want to {actionDialog} this payment of {selectedPayment ? formatCurrency(selectedPayment.amount) : ''}?
                </Typography>
                {actionDialog === 'reject' && (
                  <TextField
                    fullWidth
                    label="Rejection Reason"
                    multiline
                    rows={3}
                    sx={{ mt: 2 }}
                    id="rejection-reason"
                  />
                )}
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setActionDialog(null)}>Cancel</Button>
              <Button
                onClick={() => {
                  if (actionDialog === 'approve') {
                    handleApprove()
                  } else if (actionDialog === 'reject') {
                    const reason = (document.getElementById('rejection-reason') as HTMLInputElement)?.value || 'No reason provided'
                    handleReject(reason)
                  }
                }}
                color={actionDialog === 'approve' ? 'success' : 'error'}
                variant="contained"
                disabled={approveMutation.isPending || rejectMutation.isPending}
              >
                {approveMutation.isPending || rejectMutation.isPending ? <CircularProgress size={20} /> : actionDialog === 'approve' ? 'Approve' : 'Reject'}
              </Button>
            </DialogActions>
          </Dialog>

          {/* Snackbar for notifications */}
          <Snackbar
            open={snackbar.open}
            autoHideDuration={6000}
            onClose={() => setSnackbar({ ...snackbar, open: false })}
          >
            <Alert
              onClose={() => setSnackbar({ ...snackbar, open: false })}
              severity={snackbar.severity}
              sx={{ width: '100%' }}
            >
              {snackbar.message}
            </Alert>
          </Snackbar>
        </Box>
      </DashboardLayout>
    </ProtectedRoute>
  )
}