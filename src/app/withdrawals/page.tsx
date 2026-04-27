'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import {
  Box,
  Card,
  CardContent,
  Typography,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  InputAdornment,
  Chip,
  Alert,
  CircularProgress,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from '@mui/material'
import { Search as SearchIcon, CheckCircle as ApproveIcon, Cancel as RejectIcon } from '@mui/icons-material'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'
import { apiService } from '@/services/api'
import { formatCurrency } from '@/utils/currency'

export default function WithdrawalsPage() {
  const { t } = useTranslation()
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedWithdrawal, setSelectedWithdrawal] = useState<any>(null)
  const [actionDialog, setActionDialog] = useState<{ open: boolean; action: 'approve' | 'reject' | null }>({ open: false, action: null })
  const queryClient = useQueryClient()

  const { data: withdrawals, isLoading, error } = useQuery({
    queryKey: ['withdrawals'],
    queryFn: () => apiService.getWithdrawals(),
  })

  const processWithdrawalMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'approve' | 'reject' }) =>
      action === 'approve' ? apiService.approveWithdrawal(id) : apiService.rejectWithdrawal(id, 'Rejected by admin'),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['withdrawals'] })
      setActionDialog({ open: false, action: null })
      setSelectedWithdrawal(null)
    },
  })

  const filteredWithdrawals = withdrawals?.data?.filter((withdrawal: any) =>
    withdrawal.withdrawalId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    withdrawal.user?.username?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || []

  const handleProcessWithdrawal = (withdrawal: any, action: 'approve' | 'reject') => {
    setSelectedWithdrawal(withdrawal)
    setActionDialog({ open: true, action })
  }

  const confirmAction = () => {
    if (selectedWithdrawal && actionDialog.action) {
      processWithdrawalMutation.mutate({
        id: selectedWithdrawal._id,
        action: actionDialog.action,
      })
    }
  }

  if (isLoading) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
            <CircularProgress />
          </Box>
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  if (error) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <Alert severity="error">{t('common.error')}</Alert>
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ p: 3 }}>
          <Typography variant="h4" gutterBottom>
            {t('withdrawals.title')}
          </Typography>

          <Card sx={{ mb: 3 }}>
            <CardContent>
              <TextField
                fullWidth
                placeholder={t('withdrawals.pendingWithdrawals')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment>,
                }}
              />
            </CardContent>
          </Card>

          <Card>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>{t('withdrawals.withdrawalId')}</TableCell>
                    <TableCell>{t('common.name')}</TableCell>
                    <TableCell>{t('withdrawals.withdrawalAmount')}</TableCell>
                    <TableCell>{t('withdrawals.withdrawalStatus')}</TableCell>
                    <TableCell>{t('common.date')}</TableCell>
                    <TableCell>{t('common.actions')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredWithdrawals.map((withdrawal: any) => (
                    <TableRow key={withdrawal._id}>
                      <TableCell>{withdrawal.withdrawalId}</TableCell>
                      <TableCell>{withdrawal.user?.username}</TableCell>
                      <TableCell>{formatCurrency(withdrawal.amount || 0)}</TableCell>
                      <TableCell>
                        <Chip
                          label={t(`withdrawals.${withdrawal.status}`)}
                          color={withdrawal.status === 'pending' ? 'warning' : withdrawal.status === 'approved' ? 'success' : 'error'}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>{new Date(withdrawal.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell>
                        {withdrawal.status === 'pending' && (
                          <Box sx={{ display: 'flex', gap: 1 }}>
                            <Button
                              size="small"
                              variant="contained"
                              color="success"
                              startIcon={<ApproveIcon />}
                              onClick={() => handleProcessWithdrawal(withdrawal, 'approve')}
                            >
                              {t('withdrawals.approve')}
                            </Button>
                            <Button
                              size="small"
                              variant="outlined"
                              color="error"
                              startIcon={<RejectIcon />}
                              onClick={() => handleProcessWithdrawal(withdrawal, 'reject')}
                            >
                              {t('withdrawals.reject')}
                            </Button>
                          </Box>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>

          {/* Action Confirmation Dialog */}
          <Dialog open={actionDialog.open} onClose={() => setActionDialog({ open: false, action: null })}>
            <DialogTitle>
              {actionDialog.action === 'approve' ? t('withdrawals.approve') : t('withdrawals.reject')} {t('withdrawals.withdrawalAmount').toLowerCase()}
            </DialogTitle>
            <DialogContent>
              <Typography>
                {t('common.confirm')} {actionDialog.action === 'approve' ? t('withdrawals.approve').toLowerCase() : t('withdrawals.reject').toLowerCase()} {t('withdrawals.withdrawalAmount').toLowerCase()} {t('common.amount').toLowerCase()}: {formatCurrency(selectedWithdrawal?.amount || 0)}?
              </Typography>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setActionDialog({ open: false, action: null })}>
                {t('common.cancel')}
              </Button>
              <Button
                onClick={confirmAction}
                variant="contained"
                color={actionDialog.action === 'approve' ? 'success' : 'error'}
                disabled={processWithdrawalMutation.isPending}
              >
                {processWithdrawalMutation.isPending ? t('common.loading') : t('common.confirm')}
              </Button>
            </DialogActions>
          </Dialog>
        </Box>
      </DashboardLayout>
    </ProtectedRoute>
  )
}