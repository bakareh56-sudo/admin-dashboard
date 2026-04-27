'use client'

import { useState, useEffect } from 'react'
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
  Button,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  Alert,
  CircularProgress,
  Paper,
  IconButton,
  Tooltip,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem
} from '@mui/material'
import {
  CheckCircle,
  XCircle,
  Plus,
  Trash2,
  Search,
  Shield,
  Clock,
  AlertTriangle
} from 'lucide-react'
import { Block } from '@mui/icons-material'
import axios from 'axios'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'

const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1' })
api.interceptors.request.use(cfg => { const t = localStorage.getItem('admin_token'); if (t) cfg.headers.Authorization = `Bearer ${t}`; return cfg })

interface BlacklistedIP {
  _id: string
  ip_address: string
  reason: string
  admin_id: string
  is_active: boolean
  created_at: string
  expires_at?: string
  blocked_requests: number
  last_blocked_at?: string
  auto_generated?: boolean
}

interface BlacklistStats {
  total_blacklisted: number
  auto_generated: number
  expiring_soon: number
  total_blocked_requests: number
}

export default function IPBlacklistPage() {
  const [blacklistedIPs, setBlacklistedIPs] = useState<BlacklistedIP[]>([])
  const [stats, setStats] = useState<BlacklistStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [filterReason, setFilterReason] = useState('')

  // Add IP dialog
  const [addDialog, setAddDialog] = useState(false)
  const [newIP, setNewIP] = useState('')
  const [newReason, setNewReason] = useState('')
  const [newDuration, setNewDuration] = useState('')

  // Remove IP dialog
  const [removeDialog, setRemoveDialog] = useState<{ open: boolean; ip: string | null }>({
    open: false,
    ip: null
  })

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)
      const [ipsRes, statsRes] = await Promise.all([
        api.get('/admin/ip-blacklist'),
        api.get('/admin/ip-blacklist/stats')
      ])

      setBlacklistedIPs(ipsRes.data.data.ips)
      setStats(statsRes.data.data.stats)
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load IP blacklist data')
    } finally {
      setLoading(false)
    }
  }

  const handleAddIP = async () => {
    if (!newIP || !newReason) {
      setError('IP address and reason are required')
      return
    }

    try {
      await api.post('/admin/ip-blacklist', {
        ip_address: newIP,
        reason: newReason,
        duration: newDuration ? parseInt(newDuration) * 60 * 60 * 1000 : null // Convert hours to ms
      })

      setAddDialog(false)
      setNewIP('')
      setNewReason('')
      setNewDuration('')
      await loadData()
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to add IP to blacklist')
    }
  }

  const handleRemoveIP = async (ipAddress: string) => {
    try {
      await api.delete(`/admin/ip-blacklist/${ipAddress}`)
      setRemoveDialog({ open: false, ip: null })
      await loadData()
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to remove IP from blacklist')
    }
  }

  const filteredIPs = blacklistedIPs.filter(ip => {
    const matchesSearch = ip.ip_address.includes(searchTerm) || ip.reason.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesReason = !filterReason || ip.reason.toLowerCase().includes(filterReason.toLowerCase())
    return matchesSearch && matchesReason
  })

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  const getStatusColor = (ip: BlacklistedIP) => {
    if (!ip.is_active) return 'default'
    if (ip.expires_at && new Date(ip.expires_at) < new Date(Date.now() + 24 * 60 * 60 * 1000)) {
      return 'warning' // Expiring soon
    }
    return 'error' // Active
  }

  const getStatusText = (ip: BlacklistedIP) => {
    if (!ip.is_active) return 'Inactive'
    if (ip.expires_at && new Date(ip.expires_at) < new Date(Date.now() + 24 * 60 * 60 * 1000)) {
      return 'Expiring Soon'
    }
    return 'Active'
  }

  if (loading) {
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

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
        <Shield size={32} />
        IP Blacklist Management
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Statistics Cards */}
      {stats && (
        <Grid container spacing={3} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Total Blacklisted
                </Typography>
                <Typography variant="h4" color="error">
                  {stats.total_blacklisted}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Auto-Generated
                </Typography>
                <Typography variant="h4" color="warning">
                  {stats.auto_generated}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Expiring Soon
                </Typography>
                <Typography variant="h4" color="info">
                  {stats.expiring_soon}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
          <Grid item xs={12} sm={6} md={3}>
            <Card>
              <CardContent>
                <Typography color="textSecondary" gutterBottom>
                  Total Blocked Requests
                </Typography>
                <Typography variant="h4" color="primary">
                  {stats.total_blocked_requests.toLocaleString()}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      )}

      {/* Filters and Actions */}
      <Card sx={{ mb: 3 }}>
        <CardContent>
          <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
            <TextField
              label="Search IP or Reason"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              InputProps={{
                startAdornment: <Search size={20} style={{ marginRight: 8 }} />
              }}
              sx={{ minWidth: 250 }}
            />
            <TextField
              label="Filter by Reason"
              value={filterReason}
              onChange={(e) => setFilterReason(e.target.value)}
              sx={{ minWidth: 200 }}
            />
            <Button
              variant="contained"
              startIcon={<Plus size={16} />}
              onClick={() => setAddDialog(true)}
              sx={{ ml: 'auto' }}
            >
              Add IP to Blacklist
            </Button>
          </Box>
        </CardContent>
      </Card>

      {/* IP Blacklist Table */}
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>
            Blacklisted IPs
          </Typography>

          <TableContainer component={Paper}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell>IP Address</TableCell>
                  <TableCell>Reason</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Created</TableCell>
                  <TableCell>Expires</TableCell>
                  <TableCell>Blocked Requests</TableCell>
                  <TableCell>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {filteredIPs.map((ip) => (
                  <TableRow key={ip._id}>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Block fontSize="small" sx={{ color: 'red' }} />
                        <Typography variant="body2" fontFamily="monospace">
                          {ip.ip_address}
                        </Typography>
                        {ip.auto_generated && (
                          <Chip label="Auto" size="small" color="warning" />
                        )}
                      </Box>
                    </TableCell>
                    <TableCell>{ip.reason}</TableCell>
                    <TableCell>
                      <Chip
                        label={getStatusText(ip)}
                        color={getStatusColor(ip)}
                        size="small"
                      />
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Clock size={14} />
                        {formatDate(ip.created_at)}
                      </Box>
                    </TableCell>
                    <TableCell>
                      {ip.expires_at ? formatDate(ip.expires_at) : 'Never'}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {ip.blocked_requests.toLocaleString()}
                      </Typography>
                      {ip.last_blocked_at && (
                        <Typography variant="caption" color="text.secondary">
                          Last: {formatDate(ip.last_blocked_at)}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      {ip.is_active && (
                        <Tooltip title="Remove from Blacklist">
                          <IconButton
                            color="error"
                            onClick={() => setRemoveDialog({ open: true, ip: ip.ip_address })}
                          >
                            <Trash2 size={16} />
                          </IconButton>
                        </Tooltip>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          {filteredIPs.length === 0 && (
            <Box sx={{ textAlign: 'center', py: 4 }}>
              <Shield size={48} color="gray" />
              <Typography variant="h6" color="text.secondary" sx={{ mt: 2 }}>
                No blacklisted IPs found
              </Typography>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* Add IP Dialog */}
      <Dialog open={addDialog} onClose={() => setAddDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Add IP to Blacklist</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
              label="IP Address"
              value={newIP}
              onChange={(e) => setNewIP(e.target.value)}
              placeholder="192.168.1.1"
              fullWidth
              required
            />
            <TextField
              label="Reason"
              value={newReason}
              onChange={(e) => setNewReason(e.target.value)}
              placeholder="Suspicious activity, spam, etc."
              fullWidth
              required
              multiline
              rows={2}
            />
            <TextField
              label="Duration (hours)"
              type="number"
              value={newDuration}
              onChange={(e) => setNewDuration(e.target.value)}
              placeholder="Leave empty for permanent"
              fullWidth
              helperText="Leave empty for permanent blacklist"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAddDialog(false)}>Cancel</Button>
          <Button onClick={handleAddIP} variant="contained" color="error">
            Add to Blacklist
          </Button>
        </DialogActions>
      </Dialog>

      {/* Remove IP Dialog */}
      <Dialog
        open={removeDialog.open}
        onClose={() => setRemoveDialog({ open: false, ip: null })}
      >
        <DialogTitle>Remove IP from Blacklist</DialogTitle>
        <DialogContent>
          <Typography>
            Are you sure you want to remove {removeDialog.ip} from the blacklist?
            This will allow the IP to access the system again.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRemoveDialog({ open: false, ip: null })}>
            Cancel
          </Button>
          <Button
            onClick={() => removeDialog.ip && handleRemoveIP(removeDialog.ip)}
            color="error"
            variant="contained"
          >
            Remove
          </Button>
        </DialogActions>
      </Dialog>
        </Box>
      </DashboardLayout>
    </ProtectedRoute>
  )
}