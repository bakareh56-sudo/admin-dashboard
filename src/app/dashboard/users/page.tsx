'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import {
  Box, Paper, TextField, Button, Dialog, DialogTitle, DialogContent, DialogActions,
  Alert, CircularProgress, Chip, TablePagination, Table, TableBody, TableCell,
  TableContainer, TableHead, TableRow, IconButton, Menu, MenuItem, Grid,
  Card, CardContent, Typography, Snackbar, FormControl, InputLabel, Select,
  Divider, Tooltip, Tabs, Tab,
} from '@mui/material'
import { Search, Eye, Download } from 'lucide-react'
import { MoreVert } from '@mui/icons-material'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'
import NextLink from 'next/link'

const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1' })
api.interceptors.request.use(cfg => {
  const t = localStorage.getItem('admin_token'); if (t) cfg.headers.Authorization = `Bearer ${t}`; return cfg
})

const fmt = (n: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n || 0)

type DialogType =
  | 'freeze' | 'unfreeze' | 'ban' | 'unban' | 'balance' | 'role' | 'password'
  | 'contact' | 'delete' | 'activity' | 'assign-role' | 'remove-role' | 'force-logout'

function TabPanel({ children, value, index }: any) {
  return value === index ? <Box sx={{ pt: 1 }}>{children}</Box> : null
}

export default function UsersPage() {
  const [page, setPage] = useState(0)
  const [limit, setLimit] = useState(20)
  const [search, setSearch] = useState('')
  const [filterRole, setFilterRole] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [selected, setSelected] = useState<any>(null)
  const [dialog, setDialog] = useState<DialogType | null>(null)
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null)
  const [menuUser, setMenuUser] = useState<any>(null)
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' })
  const [form, setForm] = useState({ amount: '', reason: '', role: 'user', password: '', email: '', username: '', balanceType: 'credit' })
  const [activityTab, setActivityTab] = useState(0)
  const qc = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['users', page, limit, search, filterRole, filterStatus],
    queryFn: () => api.get('/admin/users', { params: { page: page + 1, limit, search: search || undefined, role: filterRole || undefined, status: filterStatus || undefined } }).then(r => r.data),
    refetchInterval: 30000,
  })

  const { data: statsData } = useQuery({
    queryKey: ['user-stats'],
    queryFn: () => api.get('/admin/stats').then(r => r.data),
    refetchInterval: 60000,
  })

  const { data: activityData, isLoading: activityLoading } = useQuery({
    queryKey: ['user-activity', selected?._id],
    queryFn: () => api.get(`/admin/users/${selected._id}/activity`).then(r => r.data),
    enabled: dialog === 'activity' && !!selected?._id,
  })

  const mutate = (fn: () => Promise<any>, msg: string) => ({
    mutationFn: fn,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); setSnackbar({ open: true, message: msg, severity: 'success' }); setDialog(null); setSelected(null) },
    onError: (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Action failed', severity: 'error' }),
  })

  const freezeMut = useMutation(mutate(() => api.patch(`/admin/users/${selected?._id}/freeze`), 'User frozen'))
  const unfreezeMut = useMutation(mutate(() => api.patch(`/admin/users/${selected?._id}/unfreeze`), 'User unfrozen'))
  const banMut = useMutation(mutate(() => api.patch(`/admin/users/${selected?._id}/ban`), 'User banned'))
  const unbanMut = useMutation(mutate(() => api.patch(`/admin/users/${selected?._id}/unban`), 'User unbanned'))
  const deleteMut = useMutation(mutate(() => api.delete(`/admin/users/${selected?._id}`), 'User deleted'))
  const balanceMut = useMutation(mutate(() => api.patch(`/admin/users/${selected?._id}/balance`, { amount: parseFloat(form.amount), type: form.balanceType, reason: form.reason }), 'Balance adjusted'))
  const roleMut = useMutation(mutate(() => api.patch(`/admin/users/${selected?._id}/role`, { role: form.role }), 'Role updated'))
  const passwordMut = useMutation(mutate(() => api.patch(`/admin/users/${selected?._id}/reset-password`, { password: form.password }), 'Password reset'))
  const contactMut = useMutation(mutate(() => api.patch(`/admin/users/${selected?._id}/contact`, { email: form.email, username: form.username }), 'Contact updated'))
  const assignRoleMut = useMutation(mutate(() => api.post(`/admin/users/${selected?._id}/assign-role`, { role: form.role }), 'Role assigned'))
  const removeRoleMut = useMutation(mutate(() => api.post(`/admin/users/${selected?._id}/remove-role`), 'Role removed'))
  const forceLogoutMut = useMutation(mutate(() => api.post(`/admin/users/${selected?._id}/force-logout`), 'User force-logged out'))

  const openMenu = (e: React.MouseEvent<HTMLElement>, user: any) => { setAnchorEl(e.currentTarget); setMenuUser(user) }
  const openDialog = (type: DialogType, user?: any) => {
    const u = user || menuUser
    setSelected(u)
    setForm({ amount: '', reason: '', role: u?.role || 'user', password: '', email: u?.email || '', username: u?.username || '', balanceType: 'credit' })
    setDialog(type)
    setAnchorEl(null)
    if (type === 'activity') setActivityTab(0)
  }

  const users = data?.data?.users || data?.users || data?.data || []
  const stats = statsData?.data?.stats || statsData?.stats || {}

  const exportCSV = () => {
    api.get('/admin/export/users', { responseType: 'blob' }).then(r => {
      const url = URL.createObjectURL(new Blob([r.data], { type: 'text/csv' }))
      const a = document.createElement('a'); a.href = url; a.download = 'users.csv'; a.click()
      URL.revokeObjectURL(url)
    })
  }

  const activityTransactions = activityData?.data?.transactions || []
  const activityNotifications = activityData?.data?.notifications || []

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="h4">User Management</Typography>
            <Button variant="outlined" startIcon={<Download size={16} />} onClick={exportCSV}>Export CSV</Button>
          </Box>

          <Grid container spacing={2} sx={{ mb: 3 }}>
            {[
              { label: 'Total Users', value: stats.totalUsers || 0, color: 'text.primary' },
              { label: 'Active', value: stats.activeUsers || 0, color: 'success.main' },
              { label: 'Frozen', value: stats.frozenUsers || 0, color: 'warning.main' },
              { label: 'Banned', value: stats.bannedUsers || 0, color: 'error.main' },
            ].map(s => (
              <Grid item xs={6} md={3} key={s.label}>
                <Card><CardContent>
                  <Typography variant="body2" color="textSecondary">{s.label}</Typography>
                  <Typography variant="h5" color={s.color}>{s.value}</Typography>
                </CardContent></Card>
              </Grid>
            ))}
          </Grid>

          <Paper sx={{ p: 2, mb: 2 }}>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={4}>
                <TextField fullWidth size="small" placeholder="Search by email or username…" value={search}
                  onChange={e => { setSearch(e.target.value); setPage(0) }}
                  InputProps={{ startAdornment: <Search size={18} style={{ marginRight: 8 }} /> }} />
              </Grid>
              <Grid item xs={6} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Role</InputLabel>
                  <Select value={filterRole} onChange={e => { setFilterRole(e.target.value); setPage(0) }} label="Role">
                    <MenuItem value="">All</MenuItem>
                    <MenuItem value="user">User</MenuItem>
                    <MenuItem value="admin">Admin</MenuItem>
                    <MenuItem value="super_admin">Super Admin</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={6} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Status</InputLabel>
                  <Select value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(0) }} label="Status">
                    <MenuItem value="">All</MenuItem>
                    <MenuItem value="active">Active</MenuItem>
                    <MenuItem value="frozen">Frozen</MenuItem>
                    <MenuItem value="banned">Banned</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </Paper>

          <Paper>
            {isLoading ? <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box> : (
              <>
                <TableContainer>
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>User</TableCell><TableCell>Role</TableCell>
                        <TableCell align="right">Balance</TableCell><TableCell align="right">Invested</TableCell>
                        <TableCell align="right">Withdrawn</TableCell><TableCell>KYC</TableCell>
                        <TableCell>Status</TableCell><TableCell>Joined</TableCell>
                        <TableCell align="center">Actions</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {users.map((u: any) => (
                        <TableRow key={u._id} hover>
                          <TableCell>
                            <Typography variant="body2" fontWeight="medium">{u.username}</Typography>
                            <Typography variant="caption" color="textSecondary">{u.email}</Typography>
                          </TableCell>
                          <TableCell><Chip label={u.role} size="small" color={u.role === 'super_admin' ? 'error' : u.role === 'admin' ? 'warning' : 'default'} /></TableCell>
                          <TableCell align="right">{fmt(u.balance)}</TableCell>
                          <TableCell align="right">{fmt(u.totalInvested)}</TableCell>
                          <TableCell align="right">{fmt(u.totalWithdrawn)}</TableCell>
                          <TableCell><Chip label={u.kyc_verified ? 'Verified' : 'Pending'} size="small" color={u.kyc_verified ? 'success' : 'default'} /></TableCell>
                          <TableCell>
                            <Chip label={u.is_banned ? 'Banned' : u.is_frozen ? 'Frozen' : 'Active'} size="small"
                              color={u.is_banned ? 'error' : u.is_frozen ? 'warning' : 'success'} />
                          </TableCell>
                          <TableCell><Typography variant="caption">{new Date(u.created_at).toLocaleDateString()}</Typography></TableCell>
                          <TableCell align="center">
                            <Tooltip title="View Profile">
                              <IconButton size="small" component={NextLink} href={`/dashboard/users/${u._id}`}><Eye size={14} /></IconButton>
                            </Tooltip>
                            <IconButton size="small" onClick={e => openMenu(e, u)}><MoreVert fontSize="small" /></IconButton>
                          </TableCell>
                        </TableRow>
                      ))}
                      {!users.length && <TableRow><TableCell colSpan={9} align="center">No users found</TableCell></TableRow>}
                    </TableBody>
                  </Table>
                </TableContainer>
                <TablePagination component="div" count={data?.pagination?.total || data?.total || 0}
                  page={page} onPageChange={(_, p) => setPage(p)} rowsPerPage={limit}
                  onRowsPerPageChange={e => { setLimit(parseInt(e.target.value)); setPage(0) }} />
              </>
            )}
          </Paper>

          <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
            <MenuItem onClick={() => openDialog('activity')}>View Activity</MenuItem>
            <MenuItem onClick={() => openDialog('balance')}>Adjust Balance</MenuItem>
            <MenuItem onClick={() => openDialog('role')}>Change Role</MenuItem>
            <MenuItem onClick={() => openDialog('assign-role')}>Assign Role</MenuItem>
            <MenuItem onClick={() => openDialog('remove-role')}>Remove Role</MenuItem>
            <MenuItem onClick={() => openDialog('password')}>Reset Password</MenuItem>
            <MenuItem onClick={() => openDialog('contact')}>Edit Contact</MenuItem>
            <Divider />
            {menuUser && !menuUser.is_frozen && <MenuItem onClick={() => openDialog('freeze')}>Freeze Account</MenuItem>}
            {menuUser && menuUser.is_frozen && <MenuItem onClick={() => openDialog('unfreeze')}>Unfreeze Account</MenuItem>}
            {menuUser && !menuUser.is_banned && <MenuItem onClick={() => openDialog('ban')} sx={{ color: 'error.main' }}>Ban User</MenuItem>}
            {menuUser && menuUser.is_banned && <MenuItem onClick={() => openDialog('unban')}>Unban User</MenuItem>}
            <MenuItem onClick={() => openDialog('force-logout')} sx={{ color: 'warning.main' }}>Force Logout</MenuItem>
            <Divider />
            <MenuItem onClick={() => openDialog('delete')} sx={{ color: 'error.main' }}>Delete User</MenuItem>
          </Menu>

          {/* Activity Dialog */}
          <Dialog open={dialog === 'activity'} onClose={() => setDialog(null)} maxWidth="md" fullWidth>
            <DialogTitle>Activity — {selected?.username}</DialogTitle>
            <DialogContent>
              <Tabs value={activityTab} onChange={(_, v) => setActivityTab(v)} sx={{ mb: 1 }}>
                <Tab label="Transactions" /><Tab label="Notifications" />
              </Tabs>
              {activityLoading ? <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}><CircularProgress /></Box> : (
                <>
                  <TabPanel value={activityTab} index={0}>
                    <TableContainer component={Paper} variant="outlined">
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell>Reference</TableCell><TableCell>Type</TableCell>
                            <TableCell align="right">Amount</TableCell><TableCell>Status</TableCell><TableCell>Date</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {activityTransactions.map((tx: any) => (
                            <TableRow key={tx._id} hover>
                              <TableCell sx={{ fontFamily: 'monospace', fontSize: 12 }}>{tx.reference || '—'}</TableCell>
                              <TableCell><Chip label={tx.type} size="small" variant="outlined" /></TableCell>
                              <TableCell align="right">{fmt(tx.amount)}</TableCell>
                              <TableCell><Chip label={tx.status} size="small"
                                color={tx.status === 'completed' ? 'success' : tx.status === 'failed' ? 'error' : 'warning'} /></TableCell>
                              <TableCell>{new Date(tx.created_at).toLocaleDateString()}</TableCell>
                            </TableRow>
                          ))}
                          {!activityTransactions.length && <TableRow><TableCell colSpan={5} align="center">No transactions</TableCell></TableRow>}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </TabPanel>
                  <TabPanel value={activityTab} index={1}>
                    <TableContainer component={Paper} variant="outlined">
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell>Title</TableCell><TableCell>Message</TableCell>
                            <TableCell>Type</TableCell><TableCell>Read</TableCell><TableCell>Date</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {activityNotifications.map((n: any) => (
                            <TableRow key={n._id} hover>
                              <TableCell>{n.title}</TableCell>
                              <TableCell sx={{ maxWidth: 200 }}><Typography variant="caption" noWrap>{n.message}</Typography></TableCell>
                              <TableCell><Chip label={n.type} size="small" /></TableCell>
                              <TableCell><Chip label={n.is_read ? 'Read' : 'Unread'} size="small" color={n.is_read ? 'default' : 'primary'} /></TableCell>
                              <TableCell>{new Date(n.created_at).toLocaleDateString()}</TableCell>
                            </TableRow>
                          ))}
                          {!activityNotifications.length && <TableRow><TableCell colSpan={5} align="center">No notifications</TableCell></TableRow>}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </TabPanel>
                </>
              )}
            </DialogContent>
            <DialogActions><Button onClick={() => setDialog(null)}>Close</Button></DialogActions>
          </Dialog>

          {/* Balance Dialog */}
          <Dialog open={dialog === 'balance'} onClose={() => setDialog(null)} maxWidth="xs" fullWidth>
            <DialogTitle>Adjust Balance — {selected?.username}</DialogTitle>
            <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Type</InputLabel>
                <Select value={form.balanceType} onChange={e => setForm(f => ({ ...f, balanceType: e.target.value }))} label="Type">
                  <MenuItem value="credit">Credit (Add)</MenuItem>
                  <MenuItem value="debit">Debit (Remove)</MenuItem>
                </Select>
              </FormControl>
              <TextField label="Amount" type="number" fullWidth value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
              <TextField label="Reason" fullWidth value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} />
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setDialog(null)}>Cancel</Button>
              <Button variant="contained" disabled={!form.amount || balanceMut.isPending} onClick={() => balanceMut.mutate()}>
                {balanceMut.isPending ? <CircularProgress size={20} /> : 'Apply'}
              </Button>
            </DialogActions>
          </Dialog>

          {/* Role Dialogs */}
          {(['role', 'assign-role'] as DialogType[]).map(type => (
            <Dialog key={type} open={dialog === type} onClose={() => setDialog(null)} maxWidth="xs" fullWidth>
              <DialogTitle>{type === 'role' ? 'Change' : 'Assign'} Role — {selected?.username}</DialogTitle>
              <DialogContent sx={{ pt: 2 }}>
                <FormControl fullWidth>
                  <InputLabel>Role</InputLabel>
                  <Select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))} label="Role">
                    <MenuItem value="user">User</MenuItem>
                    <MenuItem value="admin">Admin</MenuItem>
                    <MenuItem value="super_admin">Super Admin</MenuItem>
                  </Select>
                </FormControl>
              </DialogContent>
              <DialogActions>
                <Button onClick={() => setDialog(null)}>Cancel</Button>
                <Button variant="contained" disabled={roleMut.isPending || assignRoleMut.isPending}
                  onClick={() => type === 'role' ? roleMut.mutate() : assignRoleMut.mutate()}>
                  {roleMut.isPending || assignRoleMut.isPending ? <CircularProgress size={20} /> : 'Save'}
                </Button>
              </DialogActions>
            </Dialog>
          ))}

          {/* Remove Role */}
          <Dialog open={dialog === 'remove-role'} onClose={() => setDialog(null)} maxWidth="xs" fullWidth>
            <DialogTitle>Remove Role — {selected?.username}</DialogTitle>
            <DialogContent><Typography sx={{ pt: 1 }}>Reset <strong>{selected?.username}</strong> to basic user role?</Typography></DialogContent>
            <DialogActions>
              <Button onClick={() => setDialog(null)}>Cancel</Button>
              <Button variant="contained" color="warning" disabled={removeRoleMut.isPending} onClick={() => removeRoleMut.mutate()}>
                {removeRoleMut.isPending ? <CircularProgress size={20} /> : 'Remove Role'}
              </Button>
            </DialogActions>
          </Dialog>

          {/* Password Dialog */}
          <Dialog open={dialog === 'password'} onClose={() => setDialog(null)} maxWidth="xs" fullWidth>
            <DialogTitle>Reset Password — {selected?.username}</DialogTitle>
            <DialogContent sx={{ pt: 2 }}>
              <TextField fullWidth label="New Password" type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setDialog(null)}>Cancel</Button>
              <Button variant="contained" disabled={form.password.length < 8 || passwordMut.isPending} onClick={() => passwordMut.mutate()}>
                {passwordMut.isPending ? <CircularProgress size={20} /> : 'Reset'}
              </Button>
            </DialogActions>
          </Dialog>

          {/* Contact Dialog */}
          <Dialog open={dialog === 'contact'} onClose={() => setDialog(null)} maxWidth="xs" fullWidth>
            <DialogTitle>Edit Contact — {selected?.username}</DialogTitle>
            <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 2 }}>
              <TextField fullWidth label="Email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              <TextField fullWidth label="Username" value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} />
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setDialog(null)}>Cancel</Button>
              <Button variant="contained" disabled={contactMut.isPending} onClick={() => contactMut.mutate()}>
                {contactMut.isPending ? <CircularProgress size={20} /> : 'Save'}
              </Button>
            </DialogActions>
          </Dialog>

          {/* Force Logout */}
          <Dialog open={dialog === 'force-logout'} onClose={() => setDialog(null)} maxWidth="xs" fullWidth>
            <DialogTitle>Force Logout</DialogTitle>
            <DialogContent><Typography sx={{ pt: 1 }}>Force logout <strong>{selected?.username}</strong>? All sessions will be terminated.</Typography></DialogContent>
            <DialogActions>
              <Button onClick={() => setDialog(null)}>Cancel</Button>
              <Button variant="contained" color="warning" disabled={forceLogoutMut.isPending} onClick={() => forceLogoutMut.mutate()}>
                {forceLogoutMut.isPending ? <CircularProgress size={20} /> : 'Force Logout'}
              </Button>
            </DialogActions>
          </Dialog>

          {/* Confirm Dialogs */}
          {(['freeze', 'unfreeze', 'ban', 'unban', 'delete'] as DialogType[]).map(type => (
            <Dialog key={type} open={dialog === type} onClose={() => setDialog(null)} maxWidth="xs" fullWidth>
              <DialogTitle>{type.charAt(0).toUpperCase() + type.slice(1)} User</DialogTitle>
              <DialogContent>
                <Typography sx={{ pt: 1 }}>
                  Are you sure you want to <strong>{type}</strong> <strong>{selected?.username}</strong>?
                  {type === 'delete' && ' This cannot be undone.'}
                </Typography>
              </DialogContent>
              <DialogActions>
                <Button onClick={() => setDialog(null)}>Cancel</Button>
                <Button variant="contained" color={type === 'delete' || type === 'ban' ? 'error' : 'primary'}
                  disabled={freezeMut.isPending || unfreezeMut.isPending || banMut.isPending || unbanMut.isPending || deleteMut.isPending}
                  onClick={() => {
                    if (type === 'freeze') freezeMut.mutate()
                    else if (type === 'unfreeze') unfreezeMut.mutate()
                    else if (type === 'ban') banMut.mutate()
                    else if (type === 'unban') unbanMut.mutate()
                    else if (type === 'delete') deleteMut.mutate()
                  }}>Confirm</Button>
              </DialogActions>
            </Dialog>
          ))}

          <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>
            <Alert severity={snackbar.severity} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>{snackbar.message}</Alert>
          </Snackbar>
        </Box>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
