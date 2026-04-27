'use client'

import { useParams } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import {
  Box, Paper, Typography, Grid, Card, CardContent, Chip, CircularProgress,
  Alert, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Tabs, Tab, Button, LinearProgress,
} from '@mui/material'
import { ArrowLeft } from 'lucide-react'
import NextLink from 'next/link'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'

const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1' })
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('admin_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

const fmt = (n: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n || 0)

export default function UserDetailPage() {
  const params = useParams()
  const userId = params?.id as string
  const [tab, setTab] = [0, () => {}]

  const { data: userData, isLoading, error } = useQuery({
    queryKey: ['user-detail', userId],
    queryFn: () => api.get(`/admin/users/${userId}/activity`).then(r => r.data),
    enabled: !!userId,
  })

  const { data: walletData } = useQuery({
    queryKey: ['user-wallet', userId],
    queryFn: () => api.get(`/admin/wallet/user/${userId}`).then(r => r.data),
    enabled: !!userId,
  })

  const { data: investmentsData } = useQuery({
    queryKey: ['user-investments', userId],
    queryFn: () => api.get('/admin/investments', { params: { userId, limit: 10 } }).then(r => r.data),
    enabled: !!userId,
  })

  const { data: transactionsData } = useQuery({
    queryKey: ['user-transactions', userId],
    queryFn: () => api.get('/admin/export/transactions', { params: { filters: JSON.stringify({ userId }) } }).then(r => r.data),
    enabled: !!userId,
  })

  const user = userData?.user || userData?.data?.user
  const wallet = walletData?.data
  const investments = investmentsData?.data?.investments || []

  if (isLoading) return (
    <ProtectedRoute><DashboardLayout>
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 6 }}><CircularProgress /></Box>
    </DashboardLayout></ProtectedRoute>
  )

  if (error) return (
    <ProtectedRoute><DashboardLayout>
      <Box sx={{ p: 3 }}><Alert severity="error">Failed to load user details</Alert></Box>
    </DashboardLayout></ProtectedRoute>
  )

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ p: 3 }}>
          <Button component={NextLink} href="/dashboard/users" startIcon={<ArrowLeft size={16} />} sx={{ mb: 2 }}>
            Back to Users
          </Button>

          <Typography variant="h4" gutterBottom>User Profile</Typography>

          {/* Profile Info */}
          <Grid container spacing={3} sx={{ mb: 3 }}>
            <Grid item xs={12} md={6}>
              <Paper sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom>Personal Info</Typography>
                {[
                  { label: 'Username', value: user?.username },
                  { label: 'Email', value: user?.email },
                  { label: 'Role', value: user?.role },
                  { label: 'Status', value: user?.is_frozen ? 'Frozen' : user?.is_banned ? 'Banned' : 'Active' },
                  { label: 'KYC', value: user?.kyc_verified ? 'Verified' : 'Not Verified' },
                  { label: 'Joined', value: user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'N/A' },
                  { label: 'Last Login', value: user?.last_login ? new Date(user.last_login).toLocaleString() : 'N/A' },
                ].map(f => (
                  <Box key={f.label} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.75, borderBottom: '1px solid #f0f0f0' }}>
                    <Typography variant="body2" color="textSecondary">{f.label}</Typography>
                    <Typography variant="body2">{f.value || 'N/A'}</Typography>
                  </Box>
                ))}
              </Paper>
            </Grid>

            <Grid item xs={12} md={6}>
              <Paper sx={{ p: 3 }}>
                <Typography variant="h6" gutterBottom>Wallet Balances</Typography>
                {[
                  { label: 'Main Balance', value: fmt(wallet?.mainBalance || user?.balance) },
                  { label: 'Profit Balance', value: fmt(wallet?.profitBalance) },
                  { label: 'Bonus Balance', value: fmt(wallet?.bonusBalance) },
                  { label: 'Total Deposited', value: fmt(wallet?.totalDeposited) },
                  { label: 'Total Withdrawn', value: fmt(wallet?.totalWithdrawn) },
                  { label: 'Total Profit', value: fmt(wallet?.totalProfit) },
                ].map(f => (
                  <Box key={f.label} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.75, borderBottom: '1px solid #f0f0f0' }}>
                    <Typography variant="body2" color="textSecondary">{f.label}</Typography>
                    <Typography variant="body2" fontWeight="medium">{f.value}</Typography>
                  </Box>
                ))}
              </Paper>
            </Grid>
          </Grid>

          {/* Investments */}
          <Paper sx={{ mb: 3 }}>
            <Box sx={{ p: 2 }}>
              <Typography variant="h6">Investment History</Typography>
            </Box>
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Plan</TableCell>
                    <TableCell align="right">Principal</TableCell>
                    <TableCell align="right">Earned</TableCell>
                    <TableCell>Progress</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Date</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {investments.map((inv: any) => (
                    <TableRow key={inv._id} hover>
                      <TableCell>{inv.plan?.name || 'N/A'}</TableCell>
                      <TableCell align="right">{fmt(inv.principal_amount)}</TableCell>
                      <TableCell align="right" sx={{ color: 'success.main' }}>{fmt(inv.total_earned)}</TableCell>
                      <TableCell sx={{ minWidth: 120 }}>
                        <LinearProgress variant="determinate" value={Math.min(100, Math.round((inv.days_elapsed / inv.total_days) * 100))} />
                        <Typography variant="caption">{inv.days_elapsed}/{inv.total_days}d</Typography>
                      </TableCell>
                      <TableCell>
                        <Chip label={inv.status} color={inv.status === 'active' ? 'success' : 'default'} size="small" />
                      </TableCell>
                      <TableCell>{new Date(inv.created_at).toLocaleDateString()}</TableCell>
                    </TableRow>
                  ))}
                  {!investments.length && <TableRow><TableCell colSpan={6} align="center">No investments</TableCell></TableRow>}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>
        </Box>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
