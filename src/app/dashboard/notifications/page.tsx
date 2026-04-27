'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import {
  Box, Typography, Paper, Card, CardContent, Button, TextField, Dialog,
  DialogTitle, DialogContent, DialogActions, Alert, Snackbar, CircularProgress,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Chip,
  Grid, FormControl, InputLabel, Select, MenuItem, FormControlLabel, Checkbox, Tabs, Tab,
} from '@mui/material'
import { Send, Bell, Mail, MessageSquare } from 'lucide-react'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'

const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1' })
api.interceptors.request.use(cfg => {
  const t = localStorage.getItem('admin_token'); if (t) cfg.headers.Authorization = `Bearer ${t}`; return cfg
})

function TabPanel({ children, value, index }: any) {
  return value === index ? <Box sx={{ pt: 2 }}>{children}</Box> : null
}

export default function NotificationsPage() {
  const [tab, setTab] = useState(0)
  const [broadcastDialog, setBroadcastDialog] = useState(false)
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' })
  const [form, setForm] = useState({ title: '', message: '', targetRole: '', type: 'broadcast' })
  const [sendToUserForm, setSendToUserForm] = useState({ userId: '', title: '', message: '' })
  const [testEmailForm, setTestEmailForm] = useState({ email: '' })
  const [testSmsForm, setTestSmsForm] = useState({ phone: '' })
  const qc = useQueryClient()

  const { data: historyData, isLoading } = useQuery({
    queryKey: ['admin-notifications'],
    queryFn: () => api.get('/admin/notifications').then(r => r.data),
    refetchInterval: 30000,
  })

  const { data: statsData } = useQuery({
    queryKey: ['notification-stats'],
    queryFn: () => api.get('/notifications/stats').then(r => r.data),
    refetchInterval: 60000,
  })

  const broadcastMut = useMutation({
    mutationFn: () => api.post('/admin/send/broadcast', form),
    onSuccess: (res: any) => {
      qc.invalidateQueries({ queryKey: ['admin-notifications'] })
      setSnackbar({ open: true, message: `Sent to ${res.data?.data?.count || 0} users`, severity: 'success' })
      setBroadcastDialog(false)
      setForm({ title: '', message: '', targetRole: '', type: 'broadcast' })
    },
    onError: (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Failed', severity: 'error' }),
  })

  const sendToUserMut = useMutation({
    mutationFn: () => api.post(`/notifications/send/${sendToUserForm.userId}`, { title: sendToUserForm.title, message: sendToUserForm.message }),
    onSuccess: () => { setSnackbar({ open: true, message: 'Notification sent', severity: 'success' }); setSendToUserForm({ userId: '', title: '', message: '' }) },
    onError: (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Failed', severity: 'error' }),
  })

  const testEmailMut = useMutation({
    mutationFn: () => api.post('/notifications/test-email', { email: testEmailForm.email }),
    onSuccess: () => setSnackbar({ open: true, message: 'Test email sent', severity: 'success' }),
    onError: (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Email test failed', severity: 'error' }),
  })

  const testSmsMut = useMutation({
    mutationFn: () => api.post('/notifications/test-sms', { phone: testSmsForm.phone }),
    onSuccess: () => setSnackbar({ open: true, message: 'Test SMS sent', severity: 'success' }),
    onError: (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'SMS test failed', severity: 'error' }),
  })

  const notifications = historyData?.data?.notifications || historyData?.data || []
  const nStats = statsData?.data || {}

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="h4">Notifications Management</Typography>
            <Button variant="contained" startIcon={<Send size={16} />} onClick={() => setBroadcastDialog(true)}>New Broadcast</Button>
          </Box>

          <Grid container spacing={2} sx={{ mb: 3 }}>
            {[
              { label: 'Total Sent', value: nStats.totalSent || 0, color: 'text.primary' },
              { label: 'Delivered', value: nStats.delivered || 0, color: 'success.main' },
              { label: 'Unread', value: nStats.unread || 0, color: 'warning.main' },
              { label: 'Failed', value: nStats.failed || 0, color: 'error.main' },
            ].map(s => (
              <Grid item xs={6} md={3} key={s.label}>
                <Card><CardContent>
                  <Typography variant="body2" color="textSecondary">{s.label}</Typography>
                  <Typography variant="h5" color={s.color}>{s.value}</Typography>
                </CardContent></Card>
              </Grid>
            ))}
          </Grid>

          <Paper sx={{ mb: 2 }}>
            <Tabs value={tab} onChange={(_, v) => setTab(v)}>
              <Tab label="Broadcast History" />
              <Tab label="Preferences" />
              <Tab label="Send to User" />
              <Tab label="Test Channels" />
            </Tabs>
          </Paper>

          <TabPanel value={tab} index={0}>
            {isLoading ? <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box> : (
              <TableContainer component={Paper}>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>Title</TableCell><TableCell>Message</TableCell>
                      <TableCell>Type</TableCell><TableCell>Status</TableCell><TableCell>Date</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {notifications.map((n: any) => (
                      <TableRow key={n._id} hover>
                        <TableCell>{n.title}</TableCell>
                        <TableCell sx={{ maxWidth: 200 }}><Typography variant="caption" noWrap>{n.message}</Typography></TableCell>
                        <TableCell><Chip label={n.type} size="small" /></TableCell>
                        <TableCell><Chip label={n.is_read ? 'Read' : 'Unread'} size="small" color={n.is_read ? 'default' : 'primary'} /></TableCell>
                        <TableCell>{new Date(n.created_at).toLocaleString()}</TableCell>
                      </TableRow>
                    ))}
                    {!notifications.length && <TableRow><TableCell colSpan={5} align="center">No notifications yet</TableCell></TableRow>}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </TabPanel>

          <TabPanel value={tab} index={1}>
            <Paper sx={{ p: 3 }}>
              <Typography variant="h6" gutterBottom>Default Notification Channels</Typography>
              <Grid container spacing={2}>
                {[
                  { label: 'Email Notifications', icon: <Mail size={16} />, checks: ['Transaction Alerts', 'Security Alerts', 'Marketing Updates'] },
                  { label: 'Telegram Notifications', icon: <MessageSquare size={16} />, checks: ['ROI Paid', 'Deposit Confirmed', 'Withdrawal Processed'] },
                  { label: 'In-App Notifications', icon: <Bell size={16} />, checks: ['All Events'] },
                ].map(section => (
                  <Grid item xs={12} sm={4} key={section.label}>
                    <Card variant="outlined"><CardContent>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>{section.icon}<Typography variant="subtitle2">{section.label}</Typography></Box>
                      {section.checks.map(c => (
                        <FormControlLabel key={c} control={<Checkbox defaultChecked size="small" />} label={c} sx={{ display: 'block' }} />
                      ))}
                    </CardContent></Card>
                  </Grid>
                ))}
              </Grid>
            </Paper>
          </TabPanel>

          <TabPanel value={tab} index={2}>
            <Paper sx={{ p: 3, maxWidth: 600 }}>
              <Typography variant="h6" gutterBottom>Send Notification to Specific User</Typography>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <TextField fullWidth label="User ID" placeholder="Enter user ID"
                  value={sendToUserForm.userId} onChange={e => setSendToUserForm(f => ({ ...f, userId: e.target.value }))} />
                <TextField fullWidth label="Title"
                  value={sendToUserForm.title} onChange={e => setSendToUserForm(f => ({ ...f, title: e.target.value }))} />
                <TextField fullWidth multiline rows={4} label="Message"
                  value={sendToUserForm.message} onChange={e => setSendToUserForm(f => ({ ...f, message: e.target.value }))} />
                <Button variant="contained" startIcon={sendToUserMut.isPending ? <CircularProgress size={16} /> : <Send size={16} />}
                  disabled={!sendToUserForm.userId || !sendToUserForm.title || !sendToUserForm.message || sendToUserMut.isPending}
                  onClick={() => sendToUserMut.mutate()} sx={{ alignSelf: 'flex-start' }}>
                  Send Notification
                </Button>
              </Box>
            </Paper>
          </TabPanel>

          <TabPanel value={tab} index={3}>
            <Grid container spacing={3}>
              <Grid item xs={12} sm={6}>
                <Paper sx={{ p: 3 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}><Mail size={20} /><Typography variant="h6">Test Email</Typography></Box>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <TextField fullWidth label="Email Address" type="email" placeholder="test@example.com"
                      value={testEmailForm.email} onChange={e => setTestEmailForm({ email: e.target.value })} />
                    <Button variant="outlined" disabled={!testEmailForm.email || testEmailMut.isPending}
                      onClick={() => testEmailMut.mutate()}>
                      {testEmailMut.isPending ? <CircularProgress size={20} /> : 'Send Test Email'}
                    </Button>
                  </Box>
                </Paper>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Paper sx={{ p: 3 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}><MessageSquare size={20} /><Typography variant="h6">Test SMS</Typography></Box>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <TextField fullWidth label="Phone Number" placeholder="+1234567890"
                      value={testSmsForm.phone} onChange={e => setTestSmsForm({ phone: e.target.value })} />
                    <Button variant="outlined" disabled={!testSmsForm.phone || testSmsMut.isPending}
                      onClick={() => testSmsMut.mutate()}>
                      {testSmsMut.isPending ? <CircularProgress size={20} /> : 'Send Test SMS'}
                    </Button>
                  </Box>
                </Paper>
              </Grid>
            </Grid>
          </TabPanel>

          <Dialog open={broadcastDialog} onClose={() => setBroadcastDialog(false)} maxWidth="sm" fullWidth>
            <DialogTitle>Send Broadcast Notification</DialogTitle>
            <DialogContent>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
                <TextField fullWidth label="Title" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
                <TextField fullWidth multiline rows={4} label="Message" value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))} />
                <FormControl fullWidth size="small">
                  <InputLabel>Target</InputLabel>
                  <Select value={form.targetRole} onChange={e => setForm(f => ({ ...f, targetRole: e.target.value }))} label="Target">
                    <MenuItem value="">All Users</MenuItem>
                    <MenuItem value="user">Regular Users Only</MenuItem>
                    <MenuItem value="admin">Admins Only</MenuItem>
                  </Select>
                </FormControl>
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setBroadcastDialog(false)}>Cancel</Button>
              <Button variant="contained" disabled={!form.title || !form.message || broadcastMut.isPending} onClick={() => broadcastMut.mutate()}>
                {broadcastMut.isPending ? <CircularProgress size={20} /> : 'Send to All'}
              </Button>
            </DialogActions>
          </Dialog>

          <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>
            <Alert severity={snackbar.severity} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>{snackbar.message}</Alert>
          </Snackbar>
        </Box>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
