'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import {
  Box, Paper, Typography, Grid, Card, CardContent, CircularProgress,
  Alert, Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Chip, Tabs, Tab, TablePagination, LinearProgress,
} from '@mui/material'
import { Server, Activity, AlertTriangle, CheckCircle } from 'lucide-react'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'

const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1' })
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('admin_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

export default function MonitoringPage() {
  const [tab, setTab] = useState(0)
  const [page, setPage] = useState(0)
  const [limit] = useState(50)

  const { data: systemStats, isLoading: statsLoading } = useQuery({
    queryKey: ['system-stats'],
    queryFn: () => api.get('/admin/system/stats').then(r => r.data),
    refetchInterval: 15000,
  })

  const { data: apiLogs, isLoading: logsLoading } = useQuery({
    queryKey: ['api-logs', page, limit],
    queryFn: () => api.get('/admin/logs/api', { params: { page: page + 1, limit } }).then(r => r.data),
    enabled: tab === 1,
    refetchInterval: 10000,
  })

  const { data: errorLogs, isLoading: errorsLoading } = useQuery({
    queryKey: ['error-logs', page, limit],
    queryFn: () => api.get('/admin/logs/errors', { params: { page: page + 1, limit } }).then(r => r.data),
    enabled: tab === 2,
    refetchInterval: 15000,
  })

  const stats = systemStats?.data || {}

  const metricCards = [
    { label: 'Server Status', value: stats.serverStatus || 'Unknown', icon: <Server size={20} />, color: stats.serverStatus === 'healthy' ? 'success.main' : 'error.main' },
    { label: 'DB Status', value: stats.dbStatus || 'Unknown', icon: <CheckCircle size={20} />, color: stats.dbStatus === 'connected' ? 'success.main' : 'error.main' },
    { label: 'Active Sessions', value: stats.activeSessions || 0, icon: <Activity size={20} />, color: 'primary.main' },
    { label: 'Error Rate (1h)', value: `${stats.errorRate || 0}%`, icon: <AlertTriangle size={20} />, color: (stats.errorRate || 0) > 5 ? 'error.main' : 'success.main' },
  ]

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ p: 3 }}>
          <Typography variant="h4" gutterBottom>System Monitoring</Typography>

          {/* Metric Cards */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {metricCards.map(m => (
              <Grid item xs={12} sm={6} md={3} key={m.label}>
                <Card>
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                      {m.icon}
                      <Typography color="textSecondary" variant="body2">{m.label}</Typography>
                    </Box>
                    <Typography variant="h6" color={m.color}>{m.value}</Typography>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>

          {/* Performance Metrics */}
          {stats.performance && (
            <Paper sx={{ p: 2, mb: 3 }}>
              <Typography variant="h6" gutterBottom>Performance</Typography>
              <Grid container spacing={2}>
                {[
                  { label: 'CPU Usage', value: stats.performance.cpu || 0 },
                  { label: 'Memory Usage', value: stats.performance.memory || 0 },
                  { label: 'Disk Usage', value: stats.performance.disk || 0 },
                ].map(p => (
                  <Grid item xs={12} md={4} key={p.label}>
                    <Typography variant="body2" gutterBottom>{p.label}: {p.value}%</Typography>
                    <LinearProgress
                      variant="determinate"
                      value={p.value}
                      color={p.value > 80 ? 'error' : p.value > 60 ? 'warning' : 'success'}
                      sx={{ height: 8, borderRadius: 4 }}
                    />
                  </Grid>
                ))}
              </Grid>
            </Paper>
          )}

          <Paper sx={{ mb: 2 }}>
            <Tabs value={tab} onChange={(_, v) => { setTab(v); setPage(0) }}>
              <Tab label="Overview" />
              <Tab label="API Logs" />
              <Tab label="Error Logs" />
            </Tabs>
          </Paper>

          {tab === 0 && (
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <Paper sx={{ p: 2 }}>
                  <Typography variant="h6" gutterBottom>Recent Activity</Typography>
                  {statsLoading ? <CircularProgress size={24} /> : (
                    <Box>
                      {(stats.recentActivity || []).map((a: any, i: number) => (
                        <Box key={i} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.5, borderBottom: '1px solid #f0f0f0' }}>
                          <Typography variant="body2">{a.action}</Typography>
                          <Typography variant="caption" color="textSecondary">{new Date(a.timestamp).toLocaleTimeString()}</Typography>
                        </Box>
                      ))}
                      {!stats.recentActivity?.length && <Typography color="textSecondary">No recent activity</Typography>}
                    </Box>
                  )}
                </Paper>
              </Grid>
              <Grid item xs={12} md={6}>
                <Paper sx={{ p: 2 }}>
                  <Typography variant="h6" gutterBottom>System Info</Typography>
                  {[
                    { label: 'Node Version', value: stats.nodeVersion },
                    { label: 'Uptime', value: stats.uptime },
                    { label: 'Environment', value: stats.environment },
                    { label: 'Last Restart', value: stats.lastRestart ? new Date(stats.lastRestart).toLocaleString() : 'N/A' },
                  ].map(info => (
                    <Box key={info.label} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.5 }}>
                      <Typography variant="body2" color="textSecondary">{info.label}</Typography>
                      <Typography variant="body2">{info.value || 'N/A'}</Typography>
                    </Box>
                  ))}
                </Paper>
              </Grid>
            </Grid>
          )}

          {tab === 1 && (
            <Paper>
              {logsLoading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box>
              ) : (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Method</TableCell>
                        <TableCell>Path</TableCell>
                        <TableCell>Status</TableCell>
                        <TableCell>Duration</TableCell>
                        <TableCell>IP</TableCell>
                        <TableCell>Time</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {(apiLogs?.data?.logs || []).map((log: any) => (
                        <TableRow key={log._id} hover>
                          <TableCell><Chip label={log.method} size="small" /></TableCell>
                          <TableCell><Typography variant="caption" fontFamily="monospace">{log.path}</Typography></TableCell>
                          <TableCell>
                            <Chip label={log.statusCode} size="small"
                              color={log.statusCode < 400 ? 'success' : log.statusCode < 500 ? 'warning' : 'error'} />
                          </TableCell>
                          <TableCell>{log.duration}ms</TableCell>
                          <TableCell><Typography variant="caption">{log.ip}</Typography></TableCell>
                          <TableCell><Typography variant="caption">{new Date(log.timestamp).toLocaleTimeString()}</Typography></TableCell>
                        </TableRow>
                      ))}
                      {!(apiLogs?.data?.logs?.length) && <TableRow><TableCell colSpan={6} align="center">No logs found</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Paper>
          )}

          {tab === 2 && (
            <Paper>
              {errorsLoading ? (
                <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box>
              ) : (
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Level</TableCell>
                        <TableCell>Message</TableCell>
                        <TableCell>Path</TableCell>
                        <TableCell>Time</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {(errorLogs?.data?.logs || []).map((log: any) => (
                        <TableRow key={log._id} hover>
                          <TableCell>
                            <Chip label={log.level || 'error'} size="small"
                              color={log.level === 'warn' ? 'warning' : 'error'} />
                          </TableCell>
                          <TableCell><Typography variant="caption">{log.message}</Typography></TableCell>
                          <TableCell><Typography variant="caption" fontFamily="monospace">{log.path || '—'}</Typography></TableCell>
                          <TableCell><Typography variant="caption">{new Date(log.timestamp).toLocaleString()}</Typography></TableCell>
                        </TableRow>
                      ))}
                      {!(errorLogs?.data?.logs?.length) && <TableRow><TableCell colSpan={4} align="center">No errors found</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Paper>
          )}
        </Box>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
