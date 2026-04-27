
'use client'

import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import axios from 'axios'
import {
  Box, Paper, Typography, Grid, Card, CardContent, Button, CircularProgress,
  Alert, Snackbar, FormControl, InputLabel, Select, MenuItem, TextField, Divider,
} from '@mui/material'
import { Download, FileText, Users, TrendingUp, Shield } from 'lucide-react'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'

const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1' })
api.interceptors.request.use(cfg => { const t = localStorage.getItem('admin_token'); if (t) cfg.headers.Authorization = `Bearer ${t}`; return cfg })

const CARD = { bgcolor: '#1a1d2e', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.06)', p: 3 }

const reports = [
  { id: 'users', label: 'Users Report', desc: 'All registered users with balances and status', icon: <Users size={24} />, color: '#6c63ff', endpoint: '/admin/export/users', filename: 'users.csv' },
  { id: 'transactions', label: 'Transactions Report', desc: 'Full transaction ledger with all types', icon: <TrendingUp size={24} />, color: '#22c55e', endpoint: '/admin/export/transactions', filename: 'transactions.csv' },
  { id: 'deposits', label: 'Deposits Report', desc: 'All deposit records with status', icon: <FileText size={24} />, color: '#f59e0b', endpoint: '/admin/export/deposits', filename: 'deposits.csv' },
  { id: 'withdrawals', label: 'Withdrawals Report', desc: 'All withdrawal requests and outcomes', icon: <Download size={24} />, color: '#f87171', endpoint: '/admin/export/withdrawals', filename: 'withdrawals.csv' },
  { id: 'security-events', label: 'Security Events', desc: 'IP blocks, fraud flags, suspicious activity', icon: <Shield size={24} />, color: '#a78bfa', endpoint: '/admin/export/security-events', filename: 'security-events.csv' },
]

export default function ReportsPage() {
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' })
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [downloading, setDownloading] = useState<string | null>(null)

  const downloadReport = async (report: typeof reports[0]) => {
    setDownloading(report.id)
    try {
      const params: any = {}
      if (dateFrom || dateTo) params.filters = JSON.stringify({ dateFrom, dateTo })

      const res = await api.get(report.endpoint, { params, responseType: 'blob' })
      const url = URL.createObjectURL(new Blob([res.data]))
      const a = document.createElement('a')
      a.href = url
      a.download = report.filename
      a.click()
      URL.revokeObjectURL(url)
      setSnackbar({ open: true, message: `${report.label} downloaded`, severity: 'success' })
    } catch (e: any) {
      setSnackbar({ open: true, message: e.response?.data?.message || 'Download failed', severity: 'error' })
    } finally {
      setDownloading(null)
    }
  }

  const comprehensiveMut = useMutation({
    mutationFn: () => api.get('/admin/export/report').then(r => r.data),
    onSuccess: (data) => {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a'); a.href = url; a.download = 'comprehensive-report.json'; a.click()
      setSnackbar({ open: true, message: 'Comprehensive report downloaded', severity: 'success' })
    },
    onError: (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Failed', severity: 'error' }),
  })

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ p: 3 }}>
          <Typography variant="h4" sx={{ color: '#fff', fontWeight: 700, mb: 1 }}>Reports & Analytics</Typography>
          <Typography sx={{ color: 'rgba(255,255,255,0.45)', mb: 3 }}>Export platform data as CSV files</Typography>

          {/* Date filters */}
          <Box sx={{ ...CARD, mb: 3 }}>
            <Typography sx={{ color: '#fff', fontWeight: 600, mb: 2 }}>Date Range Filter (optional)</Typography>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} sm={4}>
                <TextField fullWidth size="small" label="From Date" type="date" value={dateFrom}
                  onChange={e => setDateFrom(e.target.value)} InputLabelProps={{ shrink: true }} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <TextField fullWidth size="small" label="To Date" type="date" value={dateTo}
                  onChange={e => setDateTo(e.target.value)} InputLabelProps={{ shrink: true }} />
              </Grid>
              <Grid item xs={12} sm={4}>
                <Button variant="outlined" onClick={() => { setDateFrom(''); setDateTo('') }}>Clear Dates</Button>
              </Grid>
            </Grid>
          </Box>

          {/* Report cards */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {reports.map(r => (
              <Grid item xs={12} sm={6} md={4} key={r.id}>
                <Card sx={{ bgcolor: '#1a1d2e', border: '1px solid rgba(255,255,255,0.06)', height: '100%' }}>
                  <CardContent sx={{ p: 3 }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mb: 2 }}>
                      <Box sx={{ width: 44, height: 44, borderRadius: '10px', bgcolor: `${r.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: r.color }}>
                        {r.icon}
                      </Box>
                      <Box>
                        <Typography sx={{ color: '#fff', fontWeight: 600, fontSize: 14 }}>{r.label}</Typography>
                        <Typography sx={{ color: 'rgba(255,255,255,0.45)', fontSize: 12 }}>{r.desc}</Typography>
                      </Box>
                    </Box>
                    <Button fullWidth variant="contained" startIcon={downloading === r.id ? <CircularProgress size={16} /> : <Download size={16} />}
                      disabled={downloading === r.id}
                      onClick={() => downloadReport(r)}
                      sx={{ bgcolor: r.color, '&:hover': { bgcolor: r.color, opacity: 0.9 } }}>
                      {downloading === r.id ? 'Downloading...' : 'Download CSV'}
                    </Button>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>

          {/* Comprehensive report */}
          <Box sx={CARD}>
            <Typography sx={{ color: '#fff', fontWeight: 600, mb: 1 }}>Comprehensive Report</Typography>
            <Typography sx={{ color: 'rgba(255,255,255,0.45)', fontSize: 13, mb: 2 }}>
              Download a full JSON report including all platform data, analytics, and system stats.
            </Typography>
            <Button variant="contained" startIcon={comprehensiveMut.isPending ? <CircularProgress size={16} /> : <FileText size={16} />}
              disabled={comprehensiveMut.isPending} onClick={() => comprehensiveMut.mutate()}>
              {comprehensiveMut.isPending ? 'Generating...' : 'Generate Full Report'}
            </Button>
          </Box>

          <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>
            <Alert severity={snackbar.severity} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>{snackbar.message}</Alert>
          </Snackbar>
        </Box>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
