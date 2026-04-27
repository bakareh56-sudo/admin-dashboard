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
  TextField,
  InputAdornment,
  Chip,
  Alert,
  CircularProgress,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Grid,
} from '@mui/material'
import { Search as SearchIcon, Download as DownloadIcon } from '@mui/icons-material'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'
import { apiService } from '@/services/api'

export default function AuditPage() {
  const { t } = useTranslation()
  const [searchTerm, setSearchTerm] = useState('')
  const [actionFilter, setActionFilter] = useState('')
  const [userFilter, setUserFilter] = useState('')

  const { data: auditLogs, isLoading, error } = useQuery({
    queryKey: ['audit-logs', actionFilter, userFilter],
    queryFn: () => apiService.getAuditLogs({ action: actionFilter, user: userFilter }),
  })

  const filteredLogs = auditLogs?.data?.filter((log: any) =>
    log.action?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.user?.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    log.details?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || []

  const handleExport = () => {
    // Export audit logs as CSV
    const csvContent = [
      ['Timestamp', 'User', 'Action', 'Details'].join(','),
      ...filteredLogs.map((log: any) => [
        new Date(log.timestamp).toISOString(),
        log.user?.username || 'System',
        log.action,
        `"${log.details}"`
      ].join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `audit-logs-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    window.URL.revokeObjectURL(url)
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
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="h4">
              {t('audit.title')}
            </Typography>
            <Button
              variant="outlined"
              startIcon={<DownloadIcon />}
              onClick={handleExport}
            >
              {t('audit.exportAudit')}
            </Button>
          </Box>

          <Card sx={{ mb: 3 }}>
            <CardContent>
              <Grid container spacing={2}>
                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    placeholder={t('audit.auditEntries')}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    InputProps={{
                      startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment>,
                    }}
                  />
                </Grid>
                <Grid item xs={12} md={4}>
                  <FormControl fullWidth>
                    <InputLabel>{t('audit.filterByAction')}</InputLabel>
                    <Select
                      value={actionFilter}
                      label={t('audit.filterByAction')}
                      onChange={(e) => setActionFilter(e.target.value)}
                    >
                      <MenuItem value="">All Actions</MenuItem>
                      <MenuItem value="login">Login</MenuItem>
                      <MenuItem value="logout">Logout</MenuItem>
                      <MenuItem value="create">Create</MenuItem>
                      <MenuItem value="update">Update</MenuItem>
                      <MenuItem value="delete">Delete</MenuItem>
                      <MenuItem value="approve">Approve</MenuItem>
                      <MenuItem value="reject">Reject</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} md={4}>
                  <FormControl fullWidth>
                    <InputLabel>{t('audit.filterByUser')}</InputLabel>
                    <Select
                      value={userFilter}
                      label={t('audit.filterByUser')}
                      onChange={(e) => setUserFilter(e.target.value)}
                    >
                      <MenuItem value="">All Users</MenuItem>
                      {/* This would be populated with actual users */}
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          <Card>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>{t('audit.timestamp')}</TableCell>
                    <TableCell>{t('audit.user')}</TableCell>
                    <TableCell>{t('audit.action')}</TableCell>
                    <TableCell>{t('audit.details')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredLogs.map((log: any) => (
                    <TableRow key={log._id}>
                      <TableCell>{new Date(log.timestamp).toLocaleString()}</TableCell>
                      <TableCell>{log.user?.username || 'System'}</TableCell>
                      <TableCell>
                        <Chip
                          label={log.action}
                          color={
                            log.action === 'login' ? 'success' :
                            log.action === 'logout' ? 'default' :
                            log.action === 'create' ? 'info' :
                            log.action === 'update' ? 'warning' :
                            log.action === 'delete' ? 'error' :
                            log.action === 'approve' ? 'success' :
                            log.action === 'reject' ? 'error' :
                            'default'
                          }
                          size="small"
                        />
                      </TableCell>
                      <TableCell sx={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {log.details}
                      </TableCell>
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