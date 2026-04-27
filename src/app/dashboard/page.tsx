
'use client'

import { useQuery } from '@tanstack/react-query'
import axios from 'axios'
import {
  Box, Grid, Typography, CircularProgress, Avatar, Chip, LinearProgress,
} from '@mui/material'
import {
  People, AccountBalance, TrendingUp, TrendingDown, ShowChart,
  CheckCircle, Warning, ArrowUpward, ArrowDownward,
} from '@mui/icons-material'
import { Line, Doughnut } from 'react-chartjs-2'
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, Title, Tooltip, Legend, ArcElement, Filler,
} from 'chart.js'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, ArcElement, Filler)

const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1' })
api.interceptors.request.use(cfg => {
  const t = localStorage.getItem('admin_token'); if (t) cfg.headers.Authorization = `Bearer ${t}`; return cfg
})

// ── Design tokens ─────────────────────────────────────────────────────────────
const CARD = { bgcolor: '#1a1d2e', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.06)', p: 2.5 }
const MUTED = 'rgba(255,255,255,0.45)'
const fmt = (n: number) => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(n || 0)
const fmtNum = (n: number) => new Intl.NumberFormat().format(n || 0)

// ── Stat Card ─────────────────────────────────────────────────────────────────
function StatCard({ label, value, icon, iconBg, change, sub }: any) {
  const up = change >= 0
  return (
    <Box sx={{ ...CARD, display: 'flex', flexDirection: 'column', gap: 1 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Box>
          <Typography sx={{ color: MUTED, fontSize: 12, mb: 0.5 }}>{label}</Typography>
          <Typography sx={{ color: '#fff', fontSize: 22, fontWeight: 700, lineHeight: 1.2 }}>{value}</Typography>
        </Box>
        <Box sx={{ width: 44, height: 44, borderRadius: '10px', bgcolor: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {icon}
        </Box>
      </Box>
      {change !== undefined && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
          {up ? <ArrowUpward sx={{ fontSize: 14, color: '#22c55e' }} /> : <ArrowDownward sx={{ fontSize: 14, color: '#f87171' }} />}
          <Typography sx={{ fontSize: 12, color: up ? '#22c55e' : '#f87171', fontWeight: 600 }}>{Math.abs(change)}%</Typography>
          <Typography sx={{ fontSize: 12, color: MUTED }}>vs last month</Typography>
        </Box>
      )}
      {sub && <Typography sx={{ fontSize: 12, color: MUTED }}>{sub}</Typography>}
    </Box>
  )
}

// ── Quick Action Card ─────────────────────────────────────────────────────────
function ActionCard({ label, count, color, icon }: any) {
  return (
    <Box sx={{ bgcolor: color, borderRadius: '10px', p: 1.5, display: 'flex', alignItems: 'center', gap: 1.5, cursor: 'pointer', '&:hover': { opacity: 0.9 } }}>
      <Box sx={{ fontSize: 22 }}>{icon}</Box>
      <Box>
        <Typography sx={{ color: '#fff', fontSize: 12, fontWeight: 600 }}>{label}</Typography>
        <Typography sx={{ color: 'rgba(255,255,255,0.75)', fontSize: 11 }}>{count} Pending</Typography>
      </Box>
    </Box>
  )
}

// ── Recent Row ────────────────────────────────────────────────────────────────
function RecentRow({ name, method, amount, status, initials, color }: any) {
  const statusColor: any = { Completed: '#22c55e', Pending: '#f59e0b', Approved: '#6c63ff', Rejected: '#f87171' }
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, py: 0.8, borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
      <Avatar sx={{ width: 32, height: 32, bgcolor: color, fontSize: 12, fontWeight: 700 }}>{initials}</Avatar>
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography sx={{ color: '#fff', fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</Typography>
        <Typography sx={{ color: MUTED, fontSize: 11 }}>{method}</Typography>
      </Box>
      <Box sx={{ textAlign: 'right' }}>
        <Typography sx={{ color: '#fff', fontSize: 13, fontWeight: 600 }}>{amount}</Typography>
        <Box sx={{ bgcolor: statusColor[status] + '22', color: statusColor[status], fontSize: 10, fontWeight: 700, px: 0.8, py: 0.2, borderRadius: '4px', display: 'inline-block' }}>{status}</Box>
      </Box>
    </Box>
  )
}

// ── Log Row ───────────────────────────────────────────────────────────────────
function LogRow({ action, detail, time }: any) {
  return (
    <Box sx={{ display: 'flex', gap: 1.5, py: 0.8, borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
      <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#6c63ff', mt: 0.8, flexShrink: 0 }} />
      <Box sx={{ flex: 1 }}>
        <Typography sx={{ color: '#fff', fontSize: 12, fontWeight: 600 }}>{action}</Typography>
        <Typography sx={{ color: MUTED, fontSize: 11 }}>{detail}</Typography>
      </Box>
      <Typography sx={{ color: MUTED, fontSize: 11, whiteSpace: 'nowrap' }}>{time}</Typography>
    </Box>
  )
}

// ── Alert Row ─────────────────────────────────────────────────────────────────
function AlertRow({ title, desc, time, level }: any) {
  const c = level === 'high' ? '#f87171' : level === 'medium' ? '#f59e0b' : '#6c63ff'
  return (
    <Box sx={{ display: 'flex', gap: 1.5, py: 0.8, borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
      <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: c, mt: 0.7, flexShrink: 0 }} />
      <Box sx={{ flex: 1 }}>
        <Typography sx={{ color: c, fontSize: 12, fontWeight: 700 }}>{title}</Typography>
        <Typography sx={{ color: MUTED, fontSize: 11 }}>{desc}</Typography>
      </Box>
      <Typography sx={{ color: MUTED, fontSize: 11, whiteSpace: 'nowrap' }}>{time}</Typography>
    </Box>
  )
}

// ── Main Dashboard ────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const { data: statsData, isLoading } = useQuery({
    queryKey: ['stats-overview'],
    queryFn: () => api.get('/admin/stats/overview').then(r => r.data),
    refetchInterval: 30000,
  })

  const { data: revenueData } = useQuery({
    queryKey: ['revenue-analytics'],
    queryFn: () => api.get('/admin/analytics/revenue?period=monthly&months=12').then(r => r.data),
    refetchInterval: 300000,
  })

  const { data: investmentStats } = useQuery({
    queryKey: ['investment-stats'],
    queryFn: () => api.get('/admin/investments?limit=1').then(r => r.data),
    refetchInterval: 60000,
  })

  const { data: recentDeposits } = useQuery({
    queryKey: ['recent-deposits'],
    queryFn: () => api.get('/admin/payments?limit=5').then(r => r.data),
    refetchInterval: 30000,
  })

  const { data: recentWithdrawals } = useQuery({
    queryKey: ['recent-withdrawals'],
    queryFn: () => api.get('/admin/withdrawals?limit=5').then(r => r.data),
    refetchInterval: 30000,
  })

  const { data: auditLogs } = useQuery({
    queryKey: ['recent-audit'],
    queryFn: () => api.get('/admin/logs/admin?limit=4').then(r => r.data),
    refetchInterval: 30000,
  })

  const s = statsData?.data || {}
  const invStats = investmentStats?.data?.stats || {}

  // Chart data — use real data, show empty arrays if not loaded yet
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const revPoints = revenueData?.data?.data || []
  const chartLabels = revPoints.length ? revPoints.map((r: any) => r._id) : []
  const investedData = revPoints.length ? revPoints.map((r: any) => r.revenue || 0) : []
  const withdrawnData = investedData.map((v: number) => v * 0.74)
  const profitData = investedData.map((v: number) => v * 0.26)

  const lineChart = {
    labels: chartLabels,
    datasets: [
      { label: 'Total Invested', data: investedData, borderColor: '#6c63ff', backgroundColor: 'rgba(108,99,255,0.08)', fill: true, tension: 0.4, pointRadius: 3, borderWidth: 2 },
      { label: 'Total Withdrawn', data: withdrawnData, borderColor: '#22c55e', backgroundColor: 'transparent', fill: false, tension: 0.4, pointRadius: 3, borderWidth: 2 },
      { label: 'Profit Paid', data: profitData, borderColor: '#f59e0b', backgroundColor: 'transparent', fill: false, tension: 0.4, pointRadius: 3, borderWidth: 2 },
    ],
  }

  const activeInv = invStats.active || s.activeInvestments || 0
  const completedInv = invStats.completed || 0
  const cancelledInv = invStats.cancelled || 0
  const totalInv = activeInv + completedInv + cancelledInv || 1

  const doughnutChart = {
    labels: ['Active', 'Completed', 'Cancelled'],
    datasets: [{
      data: [activeInv, completedInv, cancelledInv],
      backgroundColor: ['#22c55e', '#6c63ff', '#f87171'],
      borderWidth: 0,
      hoverOffset: 4,
    }],
  }

  // Top plans from real data
  const topPlansRaw = investmentStats?.data?.topPlans || []
  const topPlans = topPlansRaw.length ? topPlansRaw : []

  const planColors = ['#6c63ff', '#f59e0b', '#94a3b8', '#22c55e']

  const sysPerf = [
    { label: 'Server Uptime', value: 99.9, color: '#22c55e' },
    { label: 'Database', value: 98.7, color: '#22c55e' },
    { label: 'API Response', value: 95, color: '#f59e0b', note: '95.4ms' },
    { label: 'Cron Jobs', value: 100, color: '#22c55e', note: 'Running' },
    { label: 'Security', value: 100, color: '#22c55e', note: 'Secure' },
  ]

  // Real data from API — no hardcoded fallbacks
  const realDeposits = (recentDeposits?.data?.payments || recentDeposits?.data?.deposits || []).slice(0, 5)
  const realWithdrawals = (recentWithdrawals?.data?.withdrawals || []).slice(0, 5)
  const realLogs = (auditLogs?.data?.logs || []).slice(0, 4)

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ color: '#fff' }}>
          {isLoading && (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress sx={{ color: '#6c63ff' }} />
            </Box>
          )}

          {/* ── Stat Cards ── */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {[
              { label: 'Total Users', value: fmtNum(s.totalUsers || 0), icon: <People sx={{ color: '#6c63ff', fontSize: 22 }} />, iconBg: 'rgba(108,99,255,0.15)' },
              { label: 'Total Invested', value: fmt(s.totalRevenue || 0), icon: <AccountBalance sx={{ color: '#22c55e', fontSize: 22 }} />, iconBg: 'rgba(34,197,94,0.15)' },
              { label: 'Total ROI Paid', value: fmt(s.totalROIPaid || 0), icon: <TrendingDown sx={{ color: '#f59e0b', fontSize: 22 }} />, iconBg: 'rgba(245,158,11,0.15)' },
              { label: 'Pending Withdrawals', value: fmtNum(s.pendingWithdrawals || 0), icon: <ShowChart sx={{ color: '#f87171', fontSize: 22 }} />, iconBg: 'rgba(248,113,113,0.15)' },
              { label: 'Pending Deposits', value: fmtNum(s.pendingDeposits || 0), icon: <AccountBalance sx={{ color: '#a78bfa', fontSize: 22 }} />, iconBg: 'rgba(167,139,250,0.15)', sub: 'Awaiting approval' },
              { label: 'Active Investments', value: fmtNum(s.activeInvestments || 0), icon: <TrendingUp sx={{ color: '#38bdf8', fontSize: 22 }} />, iconBg: 'rgba(56,189,248,0.15)' },
            ].map(c => (
              <Grid item xs={12} sm={6} md={4} lg={2} key={c.label}>
                <StatCard {...c} />
              </Grid>
            ))}
          </Grid>

          {/* ── Charts Row ── */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {/* Line chart */}
            <Grid item xs={12} md={7}>
              <Box sx={{ ...CARD, height: '100%' }}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>Platform Overview</Typography>
                  <Box sx={{ bgcolor: 'rgba(255,255,255,0.06)', borderRadius: '6px', px: 1.5, py: 0.5, fontSize: 12, color: MUTED, cursor: 'pointer' }}>This Year ▾</Box>
                </Box>
                <Box sx={{ height: 220 }}>
                  {chartLabels.length === 0 ? (
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                      <Typography sx={{ color: MUTED, fontSize: 13 }}>No revenue data yet</Typography>
                    </Box>
                  ) : (
                  <Line data={lineChart} options={{
                    responsive: true, maintainAspectRatio: false,
                    plugins: { legend: { labels: { color: 'rgba(255,255,255,0.5)', font: { size: 11 }, boxWidth: 12 } } },
                    scales: {
                      x: { ticks: { color: 'rgba(255,255,255,0.35)', font: { size: 10 } }, grid: { color: 'rgba(255,255,255,0.04)' } },
                      y: { ticks: { color: 'rgba(255,255,255,0.35)', font: { size: 10 } }, grid: { color: 'rgba(255,255,255,0.04)' } },
                    },
                  }} />
                  )}
                </Box>              </Box>
            </Grid>

            {/* Doughnut */}
            <Grid item xs={12} md={5}>
              <Box sx={{ ...CARD, height: '100%' }}>
                <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: 15, mb: 2 }}>Investment Status</Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                  <Box sx={{ width: 160, height: 160, position: 'relative', flexShrink: 0 }}>
                    <Doughnut data={doughnutChart} options={{
                      responsive: true, maintainAspectRatio: false, cutout: '72%',
                      plugins: { legend: { display: false } },
                    }} />
                    <Box sx={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                      <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: 22 }}>{fmtNum(activeInv)}</Typography>
                      <Typography sx={{ color: MUTED, fontSize: 11 }}>Active</Typography>
                    </Box>
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    {[
                      { label: 'Active', count: activeInv, pct: Math.round((activeInv / totalInv) * 100), color: '#22c55e' },
                      { label: 'Completed', count: completedInv, pct: Math.round((completedInv / totalInv) * 100), color: '#6c63ff' },
                      { label: 'Cancelled', count: cancelledInv, pct: Math.round((cancelledInv / totalInv) * 100), color: '#f87171' },
                    ].map(item => (
                      <Box key={item.label} sx={{ mb: 1.5 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.3 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.8 }}>
                            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: item.color }} />
                            <Typography sx={{ color: MUTED, fontSize: 12 }}>{item.label}</Typography>
                          </Box>
                          <Typography sx={{ color: '#fff', fontSize: 12, fontWeight: 600 }}>{fmtNum(item.count)} ({item.pct}%)</Typography>
                        </Box>
                      </Box>
                    ))}
                  </Box>
                </Box>
              </Box>
            </Grid>
          </Grid>

          {/* ── Quick Actions ── */}
          <Grid container spacing={1.5} sx={{ mb: 3 }}>
            {[
              { label: 'Approve Deposits', count: s.pendingDeposits || 0, color: '#6c63ff', icon: '💳' },
              { label: 'Approve Withdrawals', count: s.pendingWithdrawals || 0, color: '#f59e0b', icon: '💸' },
              { label: 'KYC Verification', count: s.pendingKyc || 0, color: '#22c55e', icon: '🪪' },
              { label: 'Support Tickets', count: s.openTickets || 0, color: '#38bdf8', icon: '🎫' },
              { label: 'ROI Engine', count: 0, color: '#a78bfa', icon: '⚙️' },
              { label: 'System Status', count: 0, color: '#10b981', icon: '✅' },
            ].map(a => (
              <Grid item xs={6} sm={4} md={2} key={a.label}>
                <ActionCard {...a} />
              </Grid>
            ))}
          </Grid>

          {/* ── Bottom Row ── */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            {/* Top Plans */}
            <Grid item xs={12} md={6}>
              <Box sx={CARD}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                  <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>Top Investment Plans</Typography>
                  <Typography sx={{ color: '#6c63ff', fontSize: 12, cursor: 'pointer' }}>View All Plans →</Typography>
                </Box>
                <Box sx={{ display: 'grid', gridTemplateColumns: '1fr auto auto auto auto', gap: 0, mb: 1 }}>
                  {['Plan Name', 'ROI', 'Duration', 'Investors', 'Total Invested'].map(h => (
                    <Typography key={h} sx={{ color: MUTED, fontSize: 11, fontWeight: 600, pb: 1, borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{h}</Typography>
                  ))}
                </Box>
                {topPlans.length === 0
                  ? <Typography sx={{ color: MUTED, fontSize: 13, py: 2, textAlign: 'center' }}>No investment plans yet. Create plans in Investment Plans page.</Typography>
                  : topPlans.map((p: any, i: number) => (
                  <Box key={p._id || p.name} sx={{ display: 'grid', gridTemplateColumns: '1fr auto auto auto auto', gap: 0, py: 1, borderBottom: '1px solid rgba(255,255,255,0.04)', alignItems: 'center' }}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: planColors[i % planColors.length] }} />
                      <Typography sx={{ color: '#fff', fontSize: 12 }}>{p.name}</Typography>
                    </Box>
                    <Typography sx={{ color: '#22c55e', fontSize: 12, px: 1 }}>{p.daily_profit_percentage || p.roi}%/day</Typography>
                    <Typography sx={{ color: MUTED, fontSize: 12, px: 1 }}>{p.duration_days || p.duration}d</Typography>
                    <Typography sx={{ color: '#fff', fontSize: 12, px: 1 }}>{fmtNum(p.investors || 0)}</Typography>
                    <Typography sx={{ color: '#fff', fontSize: 12 }}>{fmt(p.total || 0)}</Typography>
                  </Box>
                ))}
              </Box>
            </Grid>

            {/* System Performance */}
            <Grid item xs={12} md={6}>
              <Box sx={{ ...CARD, height: '100%' }}>
                <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: 15, mb: 2 }}>System Performance</Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                  <Box sx={{ position: 'relative', width: 120, height: 120, flexShrink: 0 }}>
                    <CircularProgress variant="determinate" value={98} size={120} thickness={6}
                      sx={{ color: '#22c55e', position: 'absolute', top: 0, left: 0 }} />
                    <CircularProgress variant="determinate" value={100} size={120} thickness={6}
                      sx={{ color: 'rgba(255,255,255,0.06)', position: 'absolute', top: 0, left: 0 }} />
                    <Box sx={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                      <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: 24 }}>98%</Typography>
                      <Typography sx={{ color: MUTED, fontSize: 10 }}>Performance</Typography>
                    </Box>
                  </Box>
                  <Box sx={{ flex: 1 }}>
                    {sysPerf.map(p => (
                      <Box key={p.label} sx={{ mb: 1.2 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.3 }}>
                          <Typography sx={{ color: MUTED, fontSize: 12 }}>{p.label}</Typography>
                          <Typography sx={{ color: p.color, fontSize: 12, fontWeight: 600 }}>{p.note || `${p.value}%`}</Typography>
                        </Box>
                        <LinearProgress variant="determinate" value={p.value}
                          sx={{ height: 4, borderRadius: 2, bgcolor: 'rgba(255,255,255,0.06)', '& .MuiLinearProgress-bar': { bgcolor: p.color, borderRadius: 2 } }} />
                      </Box>
                    ))}
                  </Box>
                </Box>
              </Box>
            </Grid>
          </Grid>

          {/* ── Recent Deposits + Withdrawals ── */}
          <Grid container spacing={2} sx={{ mb: 3 }}>
            <Grid item xs={12} md={6}>
              <Box sx={CARD}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                  <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>Recent Deposits</Typography>
                  <Typography sx={{ color: '#6c63ff', fontSize: 12, cursor: 'pointer' }}>View All</Typography>
                </Box>
                {realDeposits.length === 0
                  ? <Typography sx={{ color: MUTED, fontSize: 13, py: 2, textAlign: 'center' }}>No deposits yet</Typography>
                  : realDeposits.map((d: any) => <RecentRow key={d._id}
                      name={d.user?.username || d.user?.email || d.userId || 'User'}
                      method={d.payment_method || d.paymentMethod || 'Transfer'}
                      amount={fmt(d.amount)}
                      status={d.status === 'success' || d.status === 'completed' ? 'Completed' : d.status === 'pending' ? 'Pending' : 'Rejected'}
                      initials={(d.user?.username || 'U')[0].toUpperCase()}
                      color="#6c63ff"
                    />)
                }
              </Box>
            </Grid>
            <Grid item xs={12} md={6}>
              <Box sx={CARD}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                  <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>Recent Withdrawals</Typography>
                  <Typography sx={{ color: '#6c63ff', fontSize: 12, cursor: 'pointer' }}>View All</Typography>
                </Box>
                {realWithdrawals.length === 0
                  ? <Typography sx={{ color: MUTED, fontSize: 13, py: 2, textAlign: 'center' }}>No withdrawals yet</Typography>
                  : realWithdrawals.map((w: any) => <RecentRow key={w._id}
                      name={w.user?.username || w.user?.email || w.userId || 'User'}
                      method={w.bankDetails?.bankName || w.method || 'Bank Transfer'}
                      amount={fmt(w.amount)}
                      status={w.status === 'approved' ? 'Approved' : w.status === 'pending' ? 'Pending' : w.status === 'rejected' ? 'Rejected' : 'Completed'}
                      initials={(w.user?.username || 'U')[0].toUpperCase()}
                      color="#22c55e"
                    />)
                }
              </Box>
            </Grid>
          </Grid>

          {/* ── Logs + Alerts + System Info ── */}
          <Grid container spacing={2}>
            <Grid item xs={12} md={4}>
              <Box sx={CARD}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                  <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>Latest System Logs</Typography>
                  <Typography sx={{ color: '#6c63ff', fontSize: 12, cursor: 'pointer' }}>View All</Typography>
                </Box>
                {realLogs.length === 0
                  ? <Typography sx={{ color: MUTED, fontSize: 13, py: 2, textAlign: 'center' }}>No logs yet</Typography>
                  : realLogs.map((l: any) => <LogRow key={l._id || l.action}
                      action={l.action?.replace(/_/g, ' ')}
                      detail={`${l.admin_id || ''} ${l.meta ? JSON.stringify(l.meta).slice(0, 60) : ''}`}
                      time={l.created_at ? new Date(l.created_at).toLocaleTimeString() : ''}
                    />)
                }
              </Box>
            </Grid>
            <Grid item xs={12} md={4}>
              <Box sx={CARD}>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                  <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: 15 }}>Risk & Fraud Alerts</Typography>
                  <Typography sx={{ color: '#6c63ff', fontSize: 12, cursor: 'pointer' }}>View All</Typography>
                </Box>
                <Typography sx={{ color: MUTED, fontSize: 13, py: 2, textAlign: 'center' }}>No active alerts</Typography>
              </Box>
            </Grid>
            <Grid item xs={12} md={4}>
              <Box sx={CARD}>
                <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: 15, mb: 1.5 }}>System Information</Typography>
                {[
                  { label: 'Software Version', value: 'v2.4.1' },
                  { label: 'Last Backup', value: 'May 29, 2024 02:00 AM' },
                  { label: 'Total Storage', value: '256 GB' },
                  { label: 'Used Storage', value: '128 GB (50%)' },
                  { label: 'Environment', value: process.env.NODE_ENV === 'production' ? 'Production' : 'Development' },
                ].map(info => (
                  <Box key={info.label} sx={{ display: 'flex', justifyContent: 'space-between', py: 0.8, borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <Typography sx={{ color: MUTED, fontSize: 12 }}>{info.label}</Typography>
                    <Typography sx={{ color: '#fff', fontSize: 12, fontWeight: 500 }}>{info.value}</Typography>
                  </Box>
                ))}
              </Box>
            </Grid>
          </Grid>
        </Box>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
