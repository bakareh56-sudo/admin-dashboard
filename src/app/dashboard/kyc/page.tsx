'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import {
  Box, Paper, Typography, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, Chip, Button, Dialog, DialogTitle, DialogContent,
  DialogActions, TextField, CircularProgress, Alert, Snackbar, Grid,
  Card, CardContent, TablePagination, FormControl, InputLabel, Select, MenuItem,
} from '@mui/material'
import { CheckCircle, XCircle, Eye } from 'lucide-react'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'

interface KYCSubmission {
  _id: string
  userId: string
  user?: { email: string; username: string }
  documentType: string
  documentUrl: string
  selfieUrl?: string
  status: 'pending' | 'approved' | 'rejected'
  rejectionReason?: string
  submittedAt: string
  reviewedAt?: string
  reviewedBy?: string
}

const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1' })
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('admin_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

export default function KYCPage() {
  const [page, setPage] = useState(0)
  const [limit, setLimit] = useState(10)
  const [filterStatus, setFilterStatus] = useState('pending')
  const [selected, setSelected] = useState<KYCSubmission | null>(null)
  const [actionDialog, setActionDialog] = useState<'approve' | 'reject' | 'view' | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' })
  const queryClient = useQueryClient()

  const { data, isLoading, error } = useQuery({
    queryKey: ['kyc', page, limit, filterStatus],
    queryFn: () => api.get('/kyc/admin', { params: { page: page + 1, limit, status: filterStatus || undefined } }).then(r => r.data),
    refetchInterval: 30000,
  })

  const approveMutation = useMutation({
    mutationFn: (id: string) => api.post(`/kyc/admin/${id}/approve`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kyc'] })
      setSnackbar({ open: true, message: 'KYC approved successfully', severity: 'success' })
      setActionDialog(null)
      setSelected(null)
    },
    onError: (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Failed to approve', severity: 'error' }),
  })

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => api.post(`/kyc/admin/${id}/reject`, { reason }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['kyc'] })
      setSnackbar({ open: true, message: 'KYC rejected', severity: 'success' })
      setActionDialog(null)
      setSelected(null)
      setRejectReason('')
    },
    onError: (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Failed to reject', severity: 'error' }),
  })

  const stats = data?.stats || {}

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ p: 3 }}>
          <Typography variant="h4" gutterBottom>KYC Verification</Typography>

          {/* Stats */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {[
              { label: 'Pending Review', value: stats.pending || 0, color: 'warning.main' },
              { label: 'Approved', value: stats.approved || 0, color: 'success.main' },
              { label: 'Rejected', value: stats.rejected || 0, color: 'error.main' },
              { label: 'Total Submitted', value: stats.total || 0, color: 'text.primary' },
            ].map(s => (
              <Grid item xs={12} sm={6} md={3} key={s.label}>
                <Card>
                  <CardContent>
                    <Typography color="textSecondary" variant="body2">{s.label}</Typography>
                    <Typography variant="h5" color={s.color}>{s.value}</Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>

          {/* Filter */}
          <Paper sx={{ p: 2, mb: 2 }}>
            <FormControl size="small" sx={{ minWidth: 160 }}>
              <InputLabel>Status</InputLabel>
              <Select value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(0) }} label="Status">
                <MenuItem value="">All</MenuItem>
                <MenuItem value="pending">Pending</MenuItem>
                <MenuItem value="approved">Approved</MenuItem>
                <MenuItem value="rejected">Rejected</MenuItem>
              </Select>
            </FormControl>
          </Paper>

          {/* Table */}
          <Paper>
            {isLoading ? (
              <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box>
            ) : error ? (
              <Box sx={{ p: 3 }}><Alert severity="error">Failed to load KYC submissions</Alert></Box>
            ) : (
              <>
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>User</TableCell>
                        <TableCell>Document Type</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell>Submitted</TableCell>
                        <TableCell>Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {(data?.submissions || []).map((kyc: KYCSubmission) => (
                        <TableRow key={kyc._id} hover>
                          <TableCell>
                            <Typography variant="body2">{kyc.user?.username || 'Unknown'}</Typography>
                            <Typography variant="caption" color="textSecondary">{kyc.user?.email || kyc.userId}</Typography>
                          </TableCell>
                          <TableCell>{kyc.documentType}</TableCell>
                          <TableCell>
                            <Chip
                              label={kyc.status.toUpperCase()}
                              color={kyc.status === 'approved' ? 'success' : kyc.status === 'rejected' ? 'error' : 'warning'}
                              size="small"
                            />
                          </TableCell>
                          <TableCell>{new Date(kyc.submittedAt).toLocaleDateString()}</TableCell>
                          <TableCell>
                            <Box sx={{ display: 'flex', gap: 1 }}>
                              <Button size="small" variant="outlined" startIcon={<Eye size={14} />}
                                onClick={() => { setSelected(kyc); setActionDialog('view') }}>
                                View
                              </Button>
                              {kyc.status === 'pending' && (
                                <>
                                  <Button size="small" color="success" variant="contained" startIcon={<CheckCircle size={14} />}
                                    onClick={() => { setSelected(kyc); setActionDialog('approve') }}>
                                    Approve
                                  </Button>
                                  <Button size="small" color="error" variant="contained" startIcon={<XCircle size={14} />}
                                    onClick={() => { setSelected(kyc); setActionDialog('reject') }}>
                                    Reject
                                  </Button>
                                </>
                              )}
                            </Box>
                          </TableCell>
                        </TableRow>
                      ))}
                      {!(data?.submissions?.length) && (
                        <TableRow><TableCell colSpan={5} align="center">No KYC submissions found</TableCell></TableRow>
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
                <TablePagination
                  component="div"
                  count={data?.total || 0}
                  page={page}
                  onPageChange={(_, p) => setPage(p)}
                  rowsPerPage={limit}
                  onRowsPerPageChange={e => { setLimit(parseInt(e.target.value)); setPage(0) }}
                />
              </>
            )}
          </Paper>

          {/* View Dialog */}
          <Dialog open={actionDialog === 'view'} onClose={() => setActionDialog(null)} maxWidth="md" fullWidth>
            <DialogTitle>KYC Document Review</DialogTitle>
            <DialogContent>
              {selected && (
                <Grid container spacing={2} sx={{ pt: 1 }}>
                  <Grid item xs={6}><Typography variant="subtitle2">User</Typography><Typography>{selected.user?.email}</Typography></Grid>
                  <Grid item xs={6}><Typography variant="subtitle2">Document Type</Typography><Typography>{selected.documentType}</Typography></Grid>
                  <Grid item xs={6}><Typography variant="subtitle2">Status</Typography>
                    <Chip label={selected.status.toUpperCase()} color={selected.status === 'approved' ? 'success' : selected.status === 'rejected' ? 'error' : 'warning'} size="small" />
                  </Grid>
                  <Grid item xs={6}><Typography variant="subtitle2">Submitted</Typography><Typography>{new Date(selected.submittedAt).toLocaleString()}</Typography></Grid>
                  {selected.documentUrl && (
                    <Grid item xs={12}>
                      <Typography variant="subtitle2" gutterBottom>Document</Typography>
                      <Button variant="outlined" href={selected.documentUrl} target="_blank">View Document</Button>
                    </Grid>
                  )}
                  {selected.selfieUrl && (
                    <Grid item xs={12}>
                      <Typography variant="subtitle2" gutterBottom>Selfie</Typography>
                      <Button variant="outlined" href={selected.selfieUrl} target="_blank">View Selfie</Button>
                    </Grid>
                  )}
                  {selected.rejectionReason && (
                    <Grid item xs={12}><Alert severity="error">Rejection reason: {selected.rejectionReason}</Alert></Grid>
                  )}
                </Grid>
              )}
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setActionDialog(null)}>Close</Button>
              {selected?.status === 'pending' && (
                <>
                  <Button color="success" variant="contained" onClick={() => setActionDialog('approve')}>Approve</Button>
                  <Button color="error" variant="contained" onClick={() => setActionDialog('reject')}>Reject</Button>
                </>
              )}
            </DialogActions>
          </Dialog>

          {/* Approve Dialog */}
          <Dialog open={actionDialog === 'approve'} onClose={() => setActionDialog(null)} maxWidth="sm" fullWidth>
            <DialogTitle>Approve KYC</DialogTitle>
            <DialogContent>
              <Typography sx={{ pt: 1 }}>Approve KYC for <strong>{selected?.user?.email}</strong>? This will verify their identity.</Typography>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setActionDialog(null)}>Cancel</Button>
              <Button color="success" variant="contained" disabled={approveMutation.isPending}
                onClick={() => selected && approveMutation.mutate(selected._id)}>
                {approveMutation.isPending ? <CircularProgress size={20} /> : 'Approve'}
              </Button>
            </DialogActions>
          </Dialog>

          {/* Reject Dialog */}
          <Dialog open={actionDialog === 'reject'} onClose={() => setActionDialog(null)} maxWidth="sm" fullWidth>
            <DialogTitle>Reject KYC</DialogTitle>
            <DialogContent>
              <Typography sx={{ pt: 1, mb: 2 }}>Provide a reason for rejecting <strong>{selected?.user?.email}</strong>'s KYC.</Typography>
              <TextField fullWidth multiline rows={3} label="Rejection Reason" value={rejectReason} onChange={e => setRejectReason(e.target.value)} />
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setActionDialog(null)}>Cancel</Button>
              <Button color="error" variant="contained" disabled={!rejectReason || rejectMutation.isPending}
                onClick={() => selected && rejectMutation.mutate({ id: selected._id, reason: rejectReason })}>
                {rejectMutation.isPending ? <CircularProgress size={20} /> : 'Reject'}
              </Button>
            </DialogActions>
          </Dialog>

          <Snackbar open={snackbar.open} autoHideDuration={5000} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>
            <Alert severity={snackbar.severity} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>{snackbar.message}</Alert>
          </Snackbar>
        </Box>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
