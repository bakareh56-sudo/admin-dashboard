'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import {
  Box, Paper, Typography, Grid, Card, CardContent, CardActions, Button,
  Dialog, DialogTitle, DialogContent, DialogActions, CircularProgress,
  Alert, Snackbar, Chip, Table, TableBody, TableCell, TableContainer,
  TableHead, TableRow, TablePagination, Tabs, Tab, Switch, FormControlLabel,
} from '@mui/material'
import { RefreshCw, CheckCircle, XCircle, Play, Search } from 'lucide-react'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'

const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1' })
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('admin_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

function TabPanel({ children, value, index }: any) {
  return value === index ? <Box sx={{ pt: 2 }}>{children}</Box> : null
}

export default function IntegrationsPage() {
  const [tab, setTab] = useState(0)
  const [page, setPage] = useState(0)
  const [limit] = useState(20)
  const [traceDialog, setTraceDialog] = useState<{ open: boolean; eventId: string; data: any }>({ open: false, eventId: '', data: null })
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' })
  const qc = useQueryClient()

  const { data: webhookData, isLoading: webhooksLoading } = useQuery({
    queryKey: ['webhook-logs', page, limit],
    queryFn: () => api.get('/admin/webhooks/logs', { params: { page: page + 1, limit } }).then(r => r.data),
    enabled: tab === 1,
    refetchInterval: 30000,
  })

  const { data: gatewayData } = useQuery({
    queryKey: ['gateway-status'],
    queryFn: () => api.get('/admin/payments/gateway-status').then(r => r.data),
    refetchInterval: 60000,
  })

  const { data: pendingEventsData, isLoading: eventsLoading } = useQuery({
    queryKey: ['pending-events'],
    queryFn: () => api.get('/admin/events/pending').then(r => r.data),
    enabled: tab === 2,
    refetchInterval: 30000,
  })

  const retryWebhookMut = useMutation({
    mutationFn: (id: string) => api.post(`/admin/webhooks/${id}/retry`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['webhook-logs'] }); setSnackbar({ open: true, message: 'Webhook retry triggered', severity: 'success' }) },
    onError: (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Failed', severity: 'error' }),
  })

  const retryAllMut = useMutation({
    mutationFn: () => api.post('/admin/webhooks/retry-all-failed'),
    onSuccess: (res: any) => { qc.invalidateQueries({ queryKey: ['webhook-logs'] }); setSnackbar({ open: true, message: `Retried ${res.data?.data?.count || 'all'} failed webhooks`, severity: 'success' }) },
    onError: (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Retry all failed', severity: 'error' }),
  })

  const replayEventMut = useMutation({
    mutationFn: (eventId: string) => api.post(`/admin/events/replay/${eventId}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['pending-events'] }); setSnackbar({ open: true, message: 'Event replayed', severity: 'success' }) },
    onError: (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Replay failed', severity: 'error' }),
  })

  const fetchTrace = async (eventId: string) => {
    try {
      const res = await api.get(`/admin/events/${eventId}/trace`)
      setTraceDialog({ open: true, eventId, data: res.data?.data || res.data })
    } catch (e: any) {
      setSnackbar({ open: true, message: e.response?.data?.message || 'Failed to fetch trace', severity: 'error' })
    }
  }

  const gateways = gatewayData?.data?.gateways || [
    { name: 'Paystack', status: 'unknown', enabled: true },
    { name: 'Flutterwave', status: 'unknown', enabled: true },
    { name: 'Stripe', status: 'unknown', enabled: false },
    { name: 'Crypto', status: 'unknown', enabled: false },
  ]
  const webhookLogs = webhookData?.data?.logs || []
  const pendingEvents = pendingEventsData?.data?.events || pendingEventsData?.data || []

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ p: 3 }}>
          <Typography variant="h4" gutterBottom>API & Integration Control</Typography>

          <Paper sx={{ mb: 3 }}>
            <Tabs value={tab} onChange={(_, v) => setTab(v)}>
              <Tab label="Payment Gateways" />
              <Tab label="Webhook Logs" />
              <Tab label="Event System" />
            </Tabs>
          </Paper>

          <TabPanel value={tab} index={0}>
            <Grid container spacing={3}>
              {gateways.map((gw: any) => (
                <Grid item xs={12} sm={6} md={3} key={gw.name}>
                  <Card>
                    <CardContent>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
                        <Typography variant="h6">{gw.name}</Typography>
                        <Chip label={gw.status === 'healthy' ? 'Online' : gw.status === 'error' ? 'Error' : 'Unknown'}
                          color={gw.status === 'healthy' ? 'success' : gw.status === 'error' ? 'error' : 'default'} size="small"
                          icon={gw.status === 'healthy' ? <CheckCircle size={12} /> : <XCircle size={12} />} />
                      </Box>
                      <FormControlLabel control={<Switch checked={gw.enabled} size="small" />} label={gw.enabled ? 'Enabled' : 'Disabled'} />
                    </CardContent>
                    <CardActions>
                      <Button size="small" startIcon={<RefreshCw size={14} />}
                        onClick={() => api.post(`/admin/payments/test-gateway/${gw.name.toLowerCase()}`)
                          .then(() => setSnackbar({ open: true, message: `${gw.name} test triggered`, severity: 'success' }))
                          .catch(() => setSnackbar({ open: true, message: 'Test failed', severity: 'error' }))}>
                        Test
                      </Button>
                    </CardActions>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </TabPanel>

          <TabPanel value={tab} index={1}>
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2 }}>
              <Button variant="contained" color="warning"
                startIcon={retryAllMut.isPending ? <CircularProgress size={16} /> : <RefreshCw size={16} />}
                disabled={retryAllMut.isPending} onClick={() => retryAllMut.mutate()}>
                Retry All Failed
              </Button>
            </Box>
            <Paper>
              {webhooksLoading ? <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box> : (
                <>
                  <TableContainer>
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableCell>Event</TableCell><TableCell>Source</TableCell>
                          <TableCell>Status</TableCell><TableCell>Received</TableCell><TableCell>Actions</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {webhookLogs.map((log: any) => (
                          <TableRow key={log._id} hover>
                            <TableCell><Typography variant="body2" fontFamily="monospace">{log.event}</Typography></TableCell>
                            <TableCell>{log.source || log.gateway}</TableCell>
                            <TableCell>
                              <Chip label={log.status}
                                color={log.status === 'processed' ? 'success' : log.status === 'failed' ? 'error' : 'warning'} size="small" />
                            </TableCell>
                            <TableCell>{new Date(log.created_at).toLocaleString()}</TableCell>
                            <TableCell>
                              {log.status === 'failed' && (
                                <Button size="small" startIcon={<RefreshCw size={14} />} onClick={() => retryWebhookMut.mutate(log._id)}>Retry</Button>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                        {!webhookLogs.length && <TableRow><TableCell colSpan={5} align="center">No webhook logs found</TableCell></TableRow>}
                      </TableBody>
                    </Table>
                  </TableContainer>
                  <TablePagination component="div" count={webhookData?.data?.pagination?.total || 0}
                    page={page} onPageChange={(_, p) => setPage(p)} rowsPerPage={limit} onRowsPerPageChange={() => {}} />
                </>
              )}
            </Paper>
          </TabPanel>

          <TabPanel value={tab} index={2}>
            <Paper>
              <Box sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h6">Pending Events</Typography>
                <Button size="small" startIcon={<RefreshCw size={14} />} onClick={() => qc.invalidateQueries({ queryKey: ['pending-events'] })}>Refresh</Button>
              </Box>
              {eventsLoading ? <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box> : (
                <TableContainer>
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableCell>Event ID</TableCell><TableCell>Type</TableCell>
                        <TableCell>Status</TableCell><TableCell>Attempts</TableCell>
                        <TableCell>Created</TableCell><TableCell>Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {pendingEvents.map((evt: any) => (
                        <TableRow key={evt._id} hover>
                          <TableCell sx={{ fontFamily: 'monospace', fontSize: 12 }}>{evt._id}</TableCell>
                          <TableCell><Chip label={evt.type || evt.event_type} size="small" variant="outlined" /></TableCell>
                          <TableCell>
                            <Chip label={evt.status || 'pending'} size="small"
                              color={evt.status === 'failed' ? 'error' : evt.status === 'processing' ? 'warning' : 'default'} />
                          </TableCell>
                          <TableCell>{evt.attempts || 0}</TableCell>
                          <TableCell>{new Date(evt.created_at).toLocaleString()}</TableCell>
                          <TableCell>
                            <Box sx={{ display: 'flex', gap: 0.5 }}>
                              <Button size="small" variant="outlined" startIcon={<Play size={12} />}
                                disabled={replayEventMut.isPending} onClick={() => replayEventMut.mutate(evt._id)}>
                                Replay
                              </Button>
                              <Button size="small" variant="outlined" color="secondary" startIcon={<Search size={12} />}
                                onClick={() => fetchTrace(evt._id)}>
                                Trace
                              </Button>
                            </Box>
                          </TableCell>
                        </TableRow>
                      ))}
                      {!pendingEvents.length && <TableRow><TableCell colSpan={6} align="center">No pending events</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Paper>
          </TabPanel>

          {/* Trace Dialog */}
          <Dialog open={traceDialog.open} onClose={() => setTraceDialog(d => ({ ...d, open: false }))} maxWidth="md" fullWidth>
            <DialogTitle>Event Trace — {traceDialog.eventId}</DialogTitle>
            <DialogContent>
              {traceDialog.data ? (
                <Box>
                  <Grid container spacing={2} sx={{ mb: 2, pt: 1 }}>
                    {traceDialog.data.type && <Grid item xs={6}><Typography variant="subtitle2">Type</Typography><Typography>{traceDialog.data.type}</Typography></Grid>}
                    {traceDialog.data.status && <Grid item xs={6}><Typography variant="subtitle2">Status</Typography>
                      <Chip label={traceDialog.data.status} size="small"
                        color={traceDialog.data.status === 'failed' ? 'error' : traceDialog.data.status === 'completed' ? 'success' : 'default'} />
                    </Grid>}
                    {traceDialog.data.attempts !== undefined && <Grid item xs={6}><Typography variant="subtitle2">Attempts</Typography><Typography>{traceDialog.data.attempts}</Typography></Grid>}
                    {traceDialog.data.created_at && <Grid item xs={6}><Typography variant="subtitle2">Created</Typography><Typography>{new Date(traceDialog.data.created_at).toLocaleString()}</Typography></Grid>}
                  </Grid>
                  {traceDialog.data.payload && (
                    <Box sx={{ mt: 2 }}>
                      <Typography variant="subtitle2" gutterBottom>Payload</Typography>
                      <Paper variant="outlined" sx={{ p: 2, bgcolor: 'grey.50' }}>
                        <Typography variant="body2" component="pre" sx={{ fontFamily: 'monospace', fontSize: 12, whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}>
                          {JSON.stringify(traceDialog.data.payload, null, 2)}
                        </Typography>
                      </Paper>
                    </Box>
                  )}
                </Box>
              ) : <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box>}
            </DialogContent>
            <DialogActions><Button onClick={() => setTraceDialog(d => ({ ...d, open: false }))}>Close</Button></DialogActions>
          </Dialog>

          <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>
            <Alert severity={snackbar.severity} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>{snackbar.message}</Alert>
          </Snackbar>
        </Box>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
