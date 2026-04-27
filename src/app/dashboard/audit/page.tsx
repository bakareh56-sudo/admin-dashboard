'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Box,
  Paper,
  TextField,
  Card,
  CardContent,
  CircularProgress,
  Chip,
  TablePagination,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Typography,
} from '@mui/material'
import { Search, Filter } from 'lucide-react'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'
import { apiService } from '@/services/api'

export default function AuditLogsPage() {
  const [page, setPage] = useState(0)
  const [limit, setLimit] = useState(20)
  const [search, setSearch] = useState('')
  const [filterAction, setFilterAction] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const { data: auditData, isLoading, error } = useQuery({
    queryKey: ['auditLogs', page, limit, search, filterAction, dateFrom, dateTo],
    queryFn: () =>
      apiService.getAuditLogs(page + 1, limit, {
        action: filterAction || undefined,
        user: search || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      }),
    refetchInterval: 60000,
  })

  const actions = [
    'USER_FREEZE',
    'USER_UNFREEZE',
    'BALANCE_ADJUSTMENT',
    'WITHDRAWAL_APPROVED',
    'WITHDRAWAL_REJECTED',
    'USER_ISOLATED',
    'USER_RELEASED',
    'PLAN_CREATED',
    'PLAN_UPDATED',
    'PLAN_DELETED',
    'SETTINGS_CHANGED',
  ]

  const getActionColor = (action: string) => {
    const colors: { [key: string]: 'success' | 'warning' | 'error' | 'info' | 'default' } = {
      USER_FREEZE: 'error',
      USER_UNFREEZE: 'success',
      BALANCE_ADJUSTMENT: 'info',
      WITHDRAWAL_APPROVED: 'success',
      WITHDRAWAL_REJECTED: 'error',
      USER_ISOLATED: 'error',
      USER_RELEASED: 'success',
      PLAN_CREATED: 'success',
      PLAN_UPDATED: 'info',
      PLAN_DELETED: 'error',
      SETTINGS_CHANGED: 'warning',
    }
    return colors[action] || 'default'
  }

  if (isLoading) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
            <CircularProgress size={60} />
          </Box>
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  const logs = auditData?.data || []

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ flexGrow: 1, p: 3 }}>
          <h1 style={{ margin: '0 0 24px 0' }}>Audit Logs</h1>

          {/* Summary Card */}
          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6} md={3}>
                  <Box>
                    <Typography color="textSecondary" variant="body2">
                      Total Actions
                    </Typography>
                    <Typography variant="h6" fontWeight="bold">
                      {auditData?.pagination?.total || 0}
                    </Typography>
                  </Box>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Box>
                    <Typography color="textSecondary" variant="body2">
                      Last 24 Hours
                    </Typography>
                    <Typography variant="h6" fontWeight="bold">
                      {logs.filter((log: any) => {
                        const logDate = new Date(log.createdAt)
                        const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000)
                        return logDate > oneDayAgo
                      }).length}
                    </Typography>
                  </Box>
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          {/* Filters */}
          <Card sx={{ mb: 3, p: 2 }}>
            <Grid container spacing={2}>
              <Grid item xs={12} sm={6} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Action</InputLabel>
                  <Select
                    value={filterAction}
                    label="Action"
                    onChange={(e) => {
                      setFilterAction(e.target.value)
                      setPage(0)
                    }}
                  >
                    <MenuItem value="">All Actions</MenuItem>
                    {actions.map((action) => (
                      <MenuItem key={action} value={action}>
                        {action}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6} md={2}>
                <TextField
                  type="date"
                  label="From"
                  value={dateFrom}
                  onChange={(e) => {
                    setDateFrom(e.target.value)
                    setPage(0)
                  }}
                  InputLabelProps={{ shrink: true }}
                  size="small"
                  fullWidth
                />
              </Grid>

              <Grid item xs={12} sm={6} md={2}>
                <TextField
                  type="date"
                  label="To"
                  value={dateTo}
                  onChange={(e) => {
                    setDateTo(e.target.value)
                    setPage(0)
                  }}
                  InputLabelProps={{ shrink: true }}
                  size="small"
                  fullWidth
                />
              </Grid>

              <Grid item xs={12} md={6}>
                <TextField
                  placeholder="Search by user ID, admin ID, or details..."
                  size="small"
                  fullWidth
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value)
                    setPage(0)
                  }}
                  InputProps={{
                    startAdornment: <Search size={18} style={{ marginRight: 8 }} />,
                  }}
                />
              </Grid>
            </Grid>
          </Card>

          {error && (
            <Typography color="error" sx={{ mb: 2 }}>
              Failed to load audit logs
            </Typography>
          )}

          {logs.length === 0 ? (
            <Card>
              <CardContent sx={{ textAlign: 'center', py: 5 }}>
                <Typography color="textSecondary">No audit logs found</Typography>
              </CardContent>
            </Card>
          ) : (
            <TableContainer component={Paper}>
              <Table>
                <TableHead sx={{ backgroundColor: '#f5f5f5' }}>
                  <TableRow>
                    <TableCell><strong>Date</strong></TableCell>
                    <TableCell><strong>Action</strong></TableCell>
                    <TableCell><strong>Admin</strong></TableCell>
                    <TableCell><strong>User ID</strong></TableCell>
                    <TableCell><strong>Details</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {logs.map((log: any) => (
                    <TableRow key={log._id} hover>
                      <TableCell sx={{ fontSize: '0.85rem' }}>
                        {new Date(log.createdAt).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={log.action}
                          size="small"
                          color={getActionColor(log.action)}
                          variant="outlined"
                        />
                      </TableCell>
                      <TableCell sx={{ fontSize: '0.85rem' }}>{log.adminId}</TableCell>
                      <TableCell sx={{ fontSize: '0.85rem' }}>{log.userId || '-'}</TableCell>
                      <TableCell sx={{ fontSize: '0.85rem', maxWidth: 250 }}>
                        {log.details ? (
                          <Box>
                            {typeof log.details === 'string'
                              ? log.details
                              : JSON.stringify(log.details).substring(0, 100) + '...'}
                          </Box>
                        ) : (
                          '-'
                        )}
                      </TableCell>
                      <TableCell>
                        <Chip
                          label={log.success ? 'Success' : 'Failed'}
                          size="small"
                          color={log.success ? 'success' : 'error'}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          <TablePagination
            rowsPerPageOptions={[10, 20, 50, 100]}
            component="div"
            count={auditData?.pagination?.total || 0}
            rowsPerPage={limit}
            page={page}
            onPageChange={(e, newPage) => setPage(newPage)}
            onRowsPerPageChange={(e) => setLimit(parseInt(e.target.value, 10))}
          />
        </Box>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
