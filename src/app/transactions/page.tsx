'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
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
  Paper,
  TextField,
  InputAdornment,
  Chip,
  Alert,
  CircularProgress,
} from '@mui/material'
import { Search as SearchIcon } from '@mui/icons-material'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'
import { apiService } from '@/services/api'
import { formatCurrency } from '@/utils/currency'

export default function TransactionsPage() {
  const { t } = useTranslation()
  const [searchTerm, setSearchTerm] = useState('')

  const { data: transactions, isLoading, error } = useQuery({
    queryKey: ['transactions'],
    queryFn: () => apiService.getTransactions(),
  })

  const filteredTransactions = transactions?.data?.filter((transaction: any) =>
    transaction.transactionId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    transaction.user?.username?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || []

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
            {t('transactions.title')}
          </Typography>

          <Card sx={{ mb: 3 }}>
            <CardContent>
              <TextField
                fullWidth
                placeholder={t('transactions.searchTransactions')}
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
                    <TableCell>{t('transactions.transactionId')}</TableCell>
                    <TableCell>{t('common.name')}</TableCell>
                    <TableCell>{t('transactions.transactionType')}</TableCell>
                    <TableCell>{t('common.amount')}</TableCell>
                    <TableCell>{t('transactions.transactionStatus')}</TableCell>
                    <TableCell>{t('common.date')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredTransactions.map((transaction: any) => (
                    <TableRow key={transaction._id}>
                      <TableCell>{transaction.transactionId}</TableCell>
                      <TableCell>{transaction.user?.username}</TableCell>
                      <TableCell>
                        <Chip
                          label={transaction.type || 'unknown'}
                          color={transaction.type === 'deposit' ? 'success' : transaction.type === 'withdrawal' ? 'warning' : 'info'}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>{formatCurrency(transaction.amount || 0)}</TableCell>
                      <TableCell>
                        <Chip
                          label={transaction.status || 'unknown'}
                          color={transaction.status === 'completed' ? 'success' : transaction.status === 'pending' ? 'warning' : 'error'}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>{new Date(transaction.createdAt).toLocaleDateString()}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>
        </Box>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
