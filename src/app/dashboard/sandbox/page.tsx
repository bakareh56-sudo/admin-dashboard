'use client'

import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import {
  Box, Paper, Typography, Grid, Card, CardContent, Button, TextField,
  CircularProgress, Alert, Snackbar, Chip, Switch, FormControlLabel,
  Select, MenuItem, FormControl, InputLabel, Divider,
} from '@mui/material'
import { FlaskConical, Play, RefreshCw, AlertTriangle } from 'lucide-react'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'

const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1' })
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('admin_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

export default function SandboxPage() {
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' | 'warning' })
  const [testUserId, setTestUserId] = useState('')
  const [testAmount, setTestAmount] = useState('1000')
  const [testType, setTestType] = useState('deposit')
  const [result, setResult] = useState<any>(null)
  const queryClient = useQueryClient()

  const { data: sandboxStatus } = useQuery({
    queryKey: ['sandbox-status'],
    queryFn: () => api.get('/admin/sandbox/status').then(r => r.data),
    refetchInterval: 30000,
  })

  const toggleSandboxMutation = useMutation({
    mutationFn: (enabled: boolean) => api.post('/admin/sandbox/toggle', { enabled }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sandbox-status'] })
      setSnackbar({ open: true, message: 'Sandbox mode toggled', severity: 'success' })
    },
    onError: (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Failed', severity: 'error' }),
  })

  const runTestMutation = useMutation({
    mutationFn: (payload: any) => api.post('/admin/sandbox/test-transaction', payload),
    onSuccess: (res) => {
      setResult(res.data)
      setSnackbar({ open: true, message: 'Test transaction executed', severity: 'success' })
    },
    onError: (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Test failed', severity: 'error' }),
  })

  const seedMutation = useMutation({
    mutationFn: () => api.post('/auth/seed'),
    onSuccess: (res) => {
      setResult(res.data)
      setSnackbar({ open: true, message: 'Database seeded successfully', severity: 'success' })
    },
    onError: (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Seed failed', severity: 'error' }),
  })

  const isSandbox = sandboxStatus?.data?.enabled || false

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
            <FlaskConical size={28} />
            <Typography variant="h4">Testing / Sandbox Mode</Typography>
            <Chip
              label={isSandbox ? 'SANDBOX ACTIVE' : 'PRODUCTION'}
              color={isSandbox ? 'warning' : 'success'}
            />
          </Box>

          {isSandbox && (
            <Alert severity="warning" sx={{ mb: 3 }}>
              <strong>Sandbox mode is active.</strong> Transactions are simulated and will NOT affect real balances.
            </Alert>
          )}

          <Grid container spacing={3}>
            {/* Toggle */}
            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>Environment Toggle</Typography>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={isSandbox}
                        onChange={e => toggleSandboxMutation.mutate(e.target.checked)}
                        disabled={toggleSandboxMutation.isPending}
                        color="warning"
                      />
                    }
                    label={isSandbox ? 'Sandbox Mode ON' : 'Production Mode'}
                  />
                  <Typography variant="caption" color="textSecondary" display="block" sx={{ mt: 1 }}>
                    Toggle between sandbox and production environments.
                  </Typography>
                </CardContent>
              </Card>
            </Grid>

            {/* Seed DB */}
            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>Seed Database</Typography>
                  <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
                    Creates test admin, user, and investment plans. Only works in development.
                  </Typography>
                  <Button
                    variant="contained" color="warning" startIcon={<RefreshCw size={16} />}
                    disabled={seedMutation.isPending}
                    onClick={() => seedMutation.mutate()}
                  >
                    {seedMutation.isPending ? <CircularProgress size={20} /> : 'Seed Database'}
                  </Button>
                </CardContent>
              </Card>
            </Grid>

            {/* Test Transaction */}
            <Grid item xs={12} md={4}>
              <Card>
                <CardContent>
                  <Typography variant="h6" gutterBottom>Simulate Transaction</Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <TextField label="User ID" size="small" value={testUserId} onChange={e => setTestUserId(e.target.value)} />
                    <TextField label="Amount" size="small" type="number" value={testAmount} onChange={e => setTestAmount(e.target.value)} />
                    <FormControl size="small">
                      <InputLabel>Type</InputLabel>
                      <Select value={testType} onChange={e => setTestType(e.target.value)} label="Type">
                        <MenuItem value="deposit">Deposit</MenuItem>
                        <MenuItem value="withdrawal">Withdrawal</MenuItem>
                        <MenuItem value="earning">ROI Earning</MenuItem>
                      </Select>
                    </FormControl>
                    <Button
                      variant="contained" startIcon={<Play size={16} />}
                      disabled={!testUserId || runTestMutation.isPending}
                      onClick={() => runTestMutation.mutate({ userId: testUserId, amount: parseFloat(testAmount), type: testType })}
                    >
                      {runTestMutation.isPending ? <CircularProgress size={20} /> : 'Run Test'}
                    </Button>
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            {/* Result */}
            {result && (
              <Grid item xs={12}>
                <Paper sx={{ p: 2 }}>
                  <Typography variant="h6" gutterBottom>Result</Typography>
                  <Box component="pre" sx={{ background: '#f5f5f5', p: 2, borderRadius: 1, overflow: 'auto', fontSize: 12 }}>
                    {JSON.stringify(result, null, 2)}
                  </Box>
                </Paper>
              </Grid>
            )}
          </Grid>

          <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>
            <Alert severity={snackbar.severity} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>{snackbar.message}</Alert>
          </Snackbar>
        </Box>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
