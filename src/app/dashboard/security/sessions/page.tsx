'use client'

import React, { useState } from 'react'
import {
  Box,
  Typography,
  Paper,
  Card,
  CardContent,
  CardActions,
  Button,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Alert,
  Snackbar,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  IconButton,
  Tooltip,
  Grid,
  Tab,
  Tabs
} from '@mui/material'
import {
  Delete as DeleteIcon,
  Refresh as RefreshIcon,
  Logout as LogoutIcon,
  PhoneAndroid as PhoneIcon,
  Computer as ComputerIcon,
  Info as InfoIcon
} from '@mui/icons-material'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'

interface TabPanelProps {
  children?: React.ReactNode
  index: number
  value: number
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, ...other } = props

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`tabpanel-${index}`}
      aria-labelledby={`tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  )
}

const SessionManagementPage: React.FC = () => {
  const [tabValue, setTabValue] = useState(0)
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' })
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false)
  const [selectedSession, setSelectedSession] = useState<any>(null)

  const queryClient = useQueryClient()

  // Fetch user sessions
  const { data: sessions, isLoading: loadingSessions } = useQuery({
    queryKey: ['user-sessions'],
    queryFn: async () => {
      const response = await fetch('/api/admin/sessions/list', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      })
      return response.json()
    }
  })

  // Fetch login history
  const { data: loginHistory, isLoading: loadingHistory } = useQuery({
    queryKey: ['login-history'],
    queryFn: async () => {
      const response = await fetch('/api/admin/sessions/login-history', {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      })
      return response.json()
    }
  })

  const logoutSessionMutation = useMutation({
    mutationFn: async (sessionId: string) => {
      const response = await fetch(`/api/admin/sessions/logout/${sessionId}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      })
      return response.json()
    },
    onSuccess: () => {
      setSnackbar({ open: true, message: 'Session terminated', severity: 'success' })
      setLogoutDialogOpen(false)
      queryClient.invalidateQueries({ queryKey: ['user-sessions'] })
    },
    onError: () => {
      setSnackbar({ open: true, message: 'Failed to logout session', severity: 'error' })
    }
  })

  const logoutOthersMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/admin/sessions/logout-others', {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      })
      return response.json()
    },
    onSuccess: () => {
      setSnackbar({ open: true, message: 'All other sessions terminated', severity: 'success' })
      queryClient.invalidateQueries({ queryKey: ['user-sessions'] })
    }
  })

  const getDeviceIcon = (device: string) => {
    if (device.toLowerCase().includes('mobile')) return <PhoneIcon />
    return <ComputerIcon />
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Session Management
      </Typography>

      <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 3 }}>
        <Tabs value={tabValue} onChange={(e, newValue) => setTabValue(newValue)}>
          <Tab label="Active Sessions" />
          <Tab label="Login History" />
        </Tabs>
      </Box>

      <TabPanel value={tabValue} index={0}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6">Your Active Sessions</Typography>
          <Button
            variant="outlined"
            color="warning"
            onClick={() => logoutOthersMutation.mutate()}
          >
            Logout All Other Sessions
          </Button>
        </Box>

        {loadingSessions ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
            <CircularProgress />
          </Box>
        ) : (
          <Grid container spacing={2}>
            {sessions?.data?.map((session: any) => (
              <Grid item xs={12} sm={6} md={4} key={session._id}>
                <Card>
                  <CardContent>
                    <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                      {getDeviceIcon(session.device)}
                      <Box sx={{ ml: 1 }}>
                        <Typography variant="h6">{session.device}</Typography>
                        <Typography variant="caption" color="text.secondary">
                          {session.browser}
                        </Typography>
                      </Box>
                    </Box>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      <strong>IP:</strong> {session.ipAddress}
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      <strong>Location:</strong> {session.location}
                    </Typography>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      <strong>Last Active:</strong> {new Date(session.lastActivity).toLocaleString()}
                    </Typography>
                    {session.isCurrent && (
                      <Chip label="Current Session" color="success" size="small" sx={{ mt: 1 }} />
                    )}
                  </CardContent>
                  {!session.isCurrent && (
                    <CardActions>
                      <Button
                        size="small"
                        color="error"
                        startIcon={<LogoutIcon />}
                        onClick={() => {
                          setSelectedSession(session)
                          setLogoutDialogOpen(true)
                        }}
                      >
                        Logout
                      </Button>
                    </CardActions>
                  )}
                </Card>
              </Grid>
            ))}
          </Grid>
        )}
      </TabPanel>

      <TabPanel value={tabValue} index={1}>
        <Typography variant="h6" gutterBottom>
          Login History
        </Typography>

        {loadingHistory ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
            <CircularProgress />
          </Box>
        ) : (
          <TableContainer>
            <Table>
              <TableHead>
                <TableRow sx={{ backgroundColor: '#f5f5f5' }}>
                  <TableCell>Date & Time</TableCell>
                  <TableCell>IP Address</TableCell>
                  <TableCell>Device</TableCell>
                  <TableCell>Browser</TableCell>
                  <TableCell>Location</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loginHistory?.data?.slice(0, 20)?.map((login: any, index: number) => (
                  <TableRow key={index}>
                    <TableCell>{new Date(login.timestamp).toLocaleString()}</TableCell>
                    <TableCell sx={{ fontFamily: 'monospace' }}>{login.ipAddress}</TableCell>
                    <TableCell>{login.device}</TableCell>
                    <TableCell>{login.browser}</TableCell>
                    <TableCell>{login.location}</TableCell>
                    <TableCell>
                      <Chip
                        label={login.successful ? 'Success' : 'Failed'}
                        color={login.successful ? 'success' : 'error'}
                        size="small"
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </TabPanel>

      {/* Logout Confirmation Dialog */}
      <Dialog open={logoutDialogOpen} onClose={() => setLogoutDialogOpen(false)}>
        <DialogTitle>Logout Session</DialogTitle>
        <DialogContent>
          <Alert severity="warning" sx={{ mt: 2 }}>
            Are you sure you want to logout this session? The user will be logged out from that device.
          </Alert>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setLogoutDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={() => logoutSessionMutation.mutate(selectedSession._id)}
            variant="contained"
            color="error"
            disabled={logoutSessionMutation.isPending}
          >
            {logoutSessionMutation.isPending ? <CircularProgress size={20} /> : 'Logout'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert severity={snackbar.severity} sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  )
}

export default SessionManagementPage
