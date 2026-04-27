'use client'

import React, { useState, useEffect } from 'react'
import {
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Button,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Avatar,
  IconButton,
  Tooltip,
  Grid,
  Card,
  CardContent,
  Divider,
  Alert,
  Snackbar,
  CircularProgress,
  Pagination,
  InputAdornment,
  Tabs,
  Tab
} from '@mui/material'
import {
  Search as SearchIcon,
  FilterList as FilterIcon,
  CheckCircle as CheckCircleIcon,
  Cancel as CancelIcon,
  Visibility as VisibilityIcon,
  Refresh as RefreshIcon,
  AccountBalance as AccountBalanceIcon,
  Person as PersonIcon,
  Schedule as ScheduleIcon,
  AttachMoney as MoneyIcon
} from '@mui/icons-material'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiService, WithdrawalRequest } from '@/services/api'

interface WithdrawalStats {
  total: number
  pending: number
  approved: number
  rejected: number
  totalAmount: number
  pendingAmount: number
}

const WithdrawalsPage: React.FC = () => {
  const [page, setPage] = useState(1)
  const [limit] = useState(20)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [selectedWithdrawal, setSelectedWithdrawal] = useState<WithdrawalRequest | null>(null)
  const [viewDialogOpen, setViewDialogOpen] = useState(false)
  const [approveDialogOpen, setApproveDialogOpen] = useState(false)
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' })
  const [activeTab, setActiveTab] = useState(0)

  const queryClient = useQueryClient()

  // Fetch withdrawals
  const { data: withdrawalsData, isLoading: withdrawalsLoading, refetch: refetchWithdrawals } = useQuery({
    queryKey: ['withdrawals', page, search, statusFilter, dateFrom, dateTo],
    queryFn: () => apiService.getWithdrawals(page, limit, {
      ...(search && { userId: search }),
      ...(statusFilter && { status: statusFilter }),
      ...(dateFrom && { dateFrom }),
      ...(dateTo && { dateTo })
    })
  })

  // Fetch pending withdrawals for stats
  const { data: pendingData } = useQuery({
    queryKey: ['pending-withdrawals'],
    queryFn: () => apiService.getPendingWithdrawals(),
    refetchInterval: 30000 // Refresh every 30 seconds
  })

  // Mutations
  const approveMutation = useMutation({
    mutationFn: (id: string) => apiService.approveWithdrawal(id),
    onSuccess: () => {
      setSnackbar({ open: true, message: 'Withdrawal approved successfully', severity: 'success' })
      setApproveDialogOpen(false)
      setSelectedWithdrawal(null)
      queryClient.invalidateQueries({ queryKey: ['withdrawals'] })
      queryClient.invalidateQueries({ queryKey: ['pending-withdrawals'] })
    },
    onError: () => {
      setSnackbar({ open: true, message: 'Failed to approve withdrawal', severity: 'error' })
    }
  })

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      apiService.rejectWithdrawal(id, reason),
    onSuccess: () => {
      setSnackbar({ open: true, message: 'Withdrawal rejected successfully', severity: 'success' })
      setRejectDialogOpen(false)
      setSelectedWithdrawal(null)
      setRejectReason('')
      queryClient.invalidateQueries({ queryKey: ['withdrawals'] })
      queryClient.invalidateQueries({ queryKey: ['pending-withdrawals'] })
    },
    onError: () => {
      setSnackbar({ open: true, message: 'Failed to reject withdrawal', severity: 'error' })
    }
  })

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'warning'
      case 'approved': return 'success'
      case 'rejected': return 'error'
      default: return 'default'
    }
  }

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('de-DE', {
      style: 'currency',
      currency: 'EUR'
    }).format(amount)
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  const handleApprove = () => {
    if (selectedWithdrawal) {
      approveMutation.mutate(selectedWithdrawal._id)
    }
  }

  const handleReject = () => {
    if (selectedWithdrawal && rejectReason.trim()) {
      rejectMutation.mutate({ id: selectedWithdrawal._id, reason: rejectReason.trim() })
    }
  }

  // Calculate stats
  const stats: WithdrawalStats = {
    total: withdrawalsData?.data?.length || 0,
    pending: pendingData?.data?.length || 0,
    approved: withdrawalsData?.data?.filter((w: WithdrawalRequest) => w.status === 'approved').length || 0,
    rejected: withdrawalsData?.data?.filter((w: WithdrawalRequest) => w.status === 'rejected').length || 0,
    totalAmount: withdrawalsData?.data?.reduce((sum: number, w: WithdrawalRequest) => sum + w.amount, 0) || 0,
    pendingAmount: pendingData?.data?.reduce((sum: number, w: WithdrawalRequest) => sum + w.amount, 0) || 0
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Withdrawal Management
      </Typography>

      {/* Stats Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Pending Withdrawals
              </Typography>
              <Typography variant="h4" color="warning.main">
                {stats.pending}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {formatCurrency(stats.pendingAmount)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Approved Today
              </Typography>
              <Typography variant="h4" color="success.main">
                {stats.approved}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Rejected Today
              </Typography>
              <Typography variant="h4" color="error.main">
                {stats.rejected}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Total Amount
              </Typography>
              <Typography variant="h4">
                {formatCurrency(stats.totalAmount)}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filters */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth
              placeholder="Search by user email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <FormControl fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                label="Status"
              >
                <MenuItem value="">All</MenuItem>
                <MenuItem value="pending">Pending</MenuItem>
                <MenuItem value="approved">Approved</MenuItem>
                <MenuItem value="rejected">Rejected</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <TextField
              fullWidth
              type="date"
              label="From Date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <TextField
              fullWidth
              type="date"
              label="To Date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={1}>
            <IconButton onClick={() => refetchWithdrawals()}>
              <RefreshIcon />
            </IconButton>
          </Grid>
        </Grid>
      </Paper>

      {/* Withdrawals Table */}
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>User</TableCell>
              <TableCell>Amount</TableCell>
              <TableCell>Bank Details</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Requested</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {withdrawalsLoading ? (
              <TableRow>
                <TableCell colSpan={6} align="center">
                  <CircularProgress />
                </TableCell>
              </TableRow>
            ) : withdrawalsData?.data?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} align="center">
                  No withdrawals found
                </TableCell>
              </TableRow>
            ) : (
              withdrawalsData?.data?.map((withdrawal: WithdrawalRequest) => (
                <TableRow key={withdrawal._id} hover>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center' }}>
                      <Avatar sx={{ mr: 2 }}>
                        <PersonIcon />
                      </Avatar>
                      <Box>
                        <Typography variant="body2" fontWeight="bold">
                          {withdrawal.userName || (withdrawal as any).user?.username || 'Unknown User'}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {withdrawal.userEmail || (withdrawal as any).user?.email || withdrawal.userId}
                        </Typography>
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell>
                    <Typography variant="h6" color="primary">
                      {formatCurrency(withdrawal.amount)}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    {withdrawal.bankDetails ? (
                      <Box>
                        <Typography variant="body2">
                          {withdrawal.bankDetails.accountName}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {withdrawal.bankDetails.accountNumber}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {withdrawal.bankDetails.bankName}
                        </Typography>
                      </Box>
                    ) : (
                      <Typography variant="body2" color="text.secondary">
                        No bank details
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={withdrawal.status}
                      color={getStatusColor(withdrawal.status) as any}
                      size="small"
                    />
                    {withdrawal.status === 'rejected' && withdrawal.rejectionReason && (
                      <Typography variant="body2" color="error" sx={{ mt: 1 }}>
                        {withdrawal.rejectionReason}
                      </Typography>
                    )}
                  </TableCell>
                  <TableCell>{formatDate(withdrawal.createdAt)}</TableCell>
                  <TableCell>
                    <Tooltip title="View Details">
                      <IconButton
                        size="small"
                        onClick={() => {
                          setSelectedWithdrawal(withdrawal)
                          setViewDialogOpen(true)
                        }}
                      >
                        <VisibilityIcon />
                      </IconButton>
                    </Tooltip>
                    {withdrawal.status === 'pending' && (
                      <>
                        <Tooltip title="Approve">
                          <IconButton
                            size="small"
                            color="success"
                            onClick={() => {
                              setSelectedWithdrawal(withdrawal)
                              setApproveDialogOpen(true)
                            }}
                          >
                            <CheckCircleIcon />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Reject">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={() => {
                              setSelectedWithdrawal(withdrawal)
                              setRejectDialogOpen(true)
                            }}
                          >
                            <CancelIcon />
                          </IconButton>
                        </Tooltip>
                      </>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Pagination */}
      {withdrawalsData?.pagination && withdrawalsData.pagination.totalPages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
          <Pagination
            count={withdrawalsData.pagination.totalPages}
            page={page}
            onChange={(e, value) => setPage(value)}
            color="primary"
          />
        </Box>
      )}

      {/* View Details Dialog */}
      <Dialog open={viewDialogOpen} onClose={() => setViewDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Withdrawal Details</DialogTitle>
        <DialogContent>
          {selectedWithdrawal && (
            <Box>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2">User</Typography>
                  <Typography>{selectedWithdrawal.userName || 'Unknown'}</Typography>
                  <Typography color="text.secondary">{selectedWithdrawal.userEmail}</Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2">Amount</Typography>
                  <Typography variant="h6" color="primary">
                    {formatCurrency(selectedWithdrawal.amount)}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2">Status</Typography>
                  <Chip
                    label={selectedWithdrawal.status}
                    color={getStatusColor(selectedWithdrawal.status) as any}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle2">Requested</Typography>
                  <Typography>{formatDate(selectedWithdrawal.createdAt)}</Typography>
                </Grid>
                {selectedWithdrawal.bankDetails && (
                  <>
                    <Grid item xs={12}>
                      <Divider sx={{ my: 1 }} />
                      <Typography variant="subtitle2" gutterBottom>
                        Bank Details
                      </Typography>
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <Typography variant="body2" color="text.secondary">
                        Account Name
                      </Typography>
                      <Typography>{selectedWithdrawal.bankDetails.accountName}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <Typography variant="body2" color="text.secondary">
                        Account Number
                      </Typography>
                      <Typography>{selectedWithdrawal.bankDetails.accountNumber}</Typography>
                    </Grid>
                    <Grid item xs={12} sm={4}>
                      <Typography variant="body2" color="text.secondary">
                        Bank Name
                      </Typography>
                      <Typography>{selectedWithdrawal.bankDetails.bankName}</Typography>
                    </Grid>
                  </>
                )}
                {selectedWithdrawal.status === 'rejected' && selectedWithdrawal.rejectionReason && (
                  <Grid item xs={12}>
                    <Alert severity="error" sx={{ mt: 2 }}>
                      <Typography variant="subtitle2">Rejection Reason:</Typography>
                      <Typography>{selectedWithdrawal.rejectionReason}</Typography>
                    </Alert>
                  </Grid>
                )}
              </Grid>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewDialogOpen(false)}>Close</Button>
          {selectedWithdrawal?.status === 'pending' && (
            <>
              <Button
                color="error"
                onClick={() => {
                  setViewDialogOpen(false)
                  setRejectDialogOpen(true)
                }}
              >
                Reject
              </Button>
              <Button
                variant="contained"
                color="success"
                onClick={() => {
                  setViewDialogOpen(false)
                  setApproveDialogOpen(true)
                }}
              >
                Approve
              </Button>
            </>
          )}
        </DialogActions>
      </Dialog>

      {/* Approve Dialog */}
      <Dialog open={approveDialogOpen} onClose={() => setApproveDialogOpen(false)}>
        <DialogTitle>Approve Withdrawal</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to approve this withdrawal of{' '}
            <strong>{selectedWithdrawal && formatCurrency(selectedWithdrawal.amount)}</strong>?
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            This action cannot be undone.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setApproveDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleApprove}
            variant="contained"
            color="success"
            disabled={approveMutation.isPending}
          >
            {approveMutation.isPending ? <CircularProgress size={20} /> : 'Approve'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={rejectDialogOpen} onClose={() => setRejectDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Reject Withdrawal</DialogTitle>
        <DialogContent>
          <Typography gutterBottom>
            Please provide a reason for rejecting this withdrawal.
          </Typography>
          <TextField
            autoFocus
            margin="dense"
            label="Rejection Reason"
            fullWidth
            multiline
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Enter the reason for rejection..."
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleReject}
            variant="contained"
            color="error"
            disabled={!rejectReason.trim() || rejectMutation.isPending}
          >
            {rejectMutation.isPending ? <CircularProgress size={20} /> : 'Reject'}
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
  )
}

export default WithdrawalsPage