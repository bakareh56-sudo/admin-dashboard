'use client'

import { useState, ReactNode } from 'react'
import {
  Box, Drawer, AppBar, Toolbar, List, Typography, Divider,
  IconButton, ListItem, ListItemButton, ListItemIcon, ListItemText,
  Avatar, Menu, MenuItem, Badge, InputBase, Collapse, Chip,
} from '@mui/material'
import {
  Dashboard, People, AccountBalance, Assessment, Security, Settings,
  Logout, Menu as MenuIcon, Person, Shield, TrendingUp, Article,
  CardGiftcard, Notifications, SupportAgent, Science, MonitorHeart,
  VerifiedUser, ExpandLess, ExpandMore, Search, Language,
  AccountBalanceWallet, SwapHoriz, ShowChart, AutoGraph, Gavel,
  AdminPanelSettings, BugReport, Backup, Api, BarChart,
} from '@mui/icons-material'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import { useQuery } from '@tanstack/react-query'
import axios from 'axios'

const adminApi = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1' })
adminApi.interceptors.request.use(cfg => {
  if (typeof window !== 'undefined') {
    const t = localStorage.getItem('admin_token'); if (t) cfg.headers.Authorization = `Bearer ${t}`
  }
  return cfg
})

const DRAWER_WIDTH = 260
const DARK_BG = '#0f1117'
const SIDEBAR_BG = '#13151e'
const ACTIVE_BG = '#6c63ff'
const HOVER_BG = 'rgba(108,99,255,0.12)'
const BORDER_COLOR = 'rgba(255,255,255,0.06)'
const TEXT_MUTED = 'rgba(255,255,255,0.45)'

interface NavItem {
  text: string
  icon: ReactNode
  path?: string
  badge?: number
  children?: NavItem[]
}

const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: 'MAIN',
    items: [
      { text: 'Dashboard', icon: <Dashboard fontSize="small" />, path: '/dashboard' },
    ],
  },
  {
    label: 'USER MANAGEMENT',
    items: [
      { text: 'Users Management', icon: <People fontSize="small" />, path: '/dashboard/users' },
      { text: 'KYC Verification', icon: <VerifiedUser fontSize="small" />, path: '/dashboard/kyc', badge: 120 },
      { text: 'Wallet Management', icon: <AccountBalanceWallet fontSize="small" />, path: '/dashboard/wallet' },
    ],
  },
  {
    label: 'FINANCIAL',
    items: [
      { text: 'Deposits', icon: <AccountBalance fontSize="small" />, path: '/dashboard/deposits', badge: 43 },
      { text: 'Withdrawals', icon: <SwapHoriz fontSize="small" />, path: '/dashboard/withdrawals', badge: 18 },
      { text: 'Investments', icon: <TrendingUp fontSize="small" />, path: '/dashboard/investments' },
      { text: 'Investment Plans', icon: <ShowChart fontSize="small" />, path: '/dashboard/plans' },
      { text: 'Transactions', icon: <Assessment fontSize="small" />, path: '/dashboard/transactions' },
      { text: 'ROI / Profit Engine', icon: <AutoGraph fontSize="small" />, path: '/dashboard/automation' },
    ],
  },
  {
    label: 'GROWTH',
    items: [
      { text: 'Referrals & Bonuses', icon: <CardGiftcard fontSize="small" />, path: '/dashboard/referrals' },
      { text: 'Support Tickets', icon: <SupportAgent fontSize="small" />, path: '/dashboard/support', badge: 7 },
      { text: 'Notifications', icon: <Notifications fontSize="small" />, path: '/dashboard/notifications' },
      { text: 'CMS Management', icon: <Article fontSize="small" />, path: '/dashboard/cms' },
    ],
  },
  {
    label: 'ANALYTICS',
    items: [
      { text: 'Reports & Analytics', icon: <BarChart fontSize="small" />, path: '/dashboard/analytics' },
      { text: 'Risk & Fraud Control', icon: <BugReport fontSize="small" />, path: '/dashboard/risk' },
    ],
  },
  {
    label: 'SYSTEM',
    items: [
      { text: 'System Settings', icon: <Settings fontSize="small" />, path: '/dashboard/settings' },
      { text: 'Platform Control', icon: <AdminPanelSettings fontSize="small" />, path: '/dashboard/platform-control' },
      { text: 'Audit Logs', icon: <Gavel fontSize="small" />, path: '/dashboard/audit' },
      { text: 'API & Integrations', icon: <Api fontSize="small" />, path: '/dashboard/integrations' },
      { text: 'System Monitoring', icon: <MonitorHeart fontSize="small" />, path: '/dashboard/monitoring' },
    ],
  },
]

function NavItemRow({ item, depth = 0 }: { item: NavItem; depth?: number }) {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const isActive = item.path ? pathname === item.path : false
  const hasChildren = item.children && item.children.length > 0

  if (hasChildren) {
    return (
      <>
        <ListItem disablePadding>
          <ListItemButton
            onClick={() => setOpen(!open)}
            sx={{
              pl: 2 + depth * 1.5,
              py: 0.7,
              borderRadius: '8px',
              mx: 1,
              mb: 0.3,
              color: TEXT_MUTED,
              '&:hover': { bgcolor: HOVER_BG, color: '#fff' },
            }}
          >
            <ListItemIcon sx={{ minWidth: 32, color: 'inherit' }}>{item.icon}</ListItemIcon>
            <ListItemText primary={item.text} primaryTypographyProps={{ fontSize: 13 }} />
            {open ? <ExpandLess fontSize="small" /> : <ExpandMore fontSize="small" />}
          </ListItemButton>
        </ListItem>
        <Collapse in={open}>
          <List disablePadding>
            {item.children!.map(child => <NavItemRow key={child.path} item={child} depth={depth + 1} />)}
          </List>
        </Collapse>
      </>
    )
  }

  return (
    <ListItem disablePadding>
      <ListItemButton
        component={Link}
        href={item.path!}
        sx={{
          pl: 2 + depth * 1.5,
          py: 0.7,
          borderRadius: '8px',
          mx: 1,
          mb: 0.3,
          bgcolor: isActive ? ACTIVE_BG : 'transparent',
          color: isActive ? '#fff' : TEXT_MUTED,
          '&:hover': { bgcolor: isActive ? ACTIVE_BG : HOVER_BG, color: '#fff' },
          transition: 'all 0.15s',
        }}
      >
        <ListItemIcon sx={{ minWidth: 32, color: 'inherit' }}>{item.icon}</ListItemIcon>
        <ListItemText primary={item.text} primaryTypographyProps={{ fontSize: 13, fontWeight: isActive ? 600 : 400 }} />
        {item.badge ? (
          <Box sx={{ bgcolor: isActive ? 'rgba(255,255,255,0.25)' : '#6c63ff', color: '#fff', borderRadius: '10px', px: 0.8, py: 0.1, fontSize: 11, fontWeight: 700, minWidth: 22, textAlign: 'center' }}>
            {item.badge}
          </Box>
        ) : null}
      </ListItemButton>
    </ListItem>
  )
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const [drawerOpen, setDrawerOpen] = useState(true)
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null)
  const { user, logout } = useAuth()
  const pathname = usePathname()
  const router = useRouter()

  // Live badge counts
  const { data: statsData } = useQuery({
    queryKey: ['admin-badge-stats'],
    queryFn: () => adminApi.get('/admin/stats').then(r => r.data),
    refetchInterval: 30000,
    retry: false,
  })
  const liveStats = statsData?.data || {}
  const pendingDeposits = liveStats.pendingDeposits || 0
  const pendingWithdrawals = liveStats.pendingWithdrawals || 0
  const pendingKyc = liveStats.pendingKyc || 0
  const openTickets = liveStats.openTickets || 0

  // Inject live counts into nav items
  const liveNavGroups = navGroups.map(group => ({
    ...group,
    items: group.items.map(item => {
      if (item.path === '/dashboard/deposits') return { ...item, badge: pendingDeposits || undefined }
      if (item.path === '/dashboard/withdrawals') return { ...item, badge: pendingWithdrawals || undefined }
      if (item.path === '/dashboard/kyc') return { ...item, badge: pendingKyc || undefined }
      if (item.path === '/dashboard/support') return { ...item, badge: openTickets || undefined }
      return item
    }),
  }))

  const currentPage = navGroups.flatMap(g => g.items).find(i => i.path === pathname)?.text || 'Dashboard'

  const sidebar = (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', bgcolor: SIDEBAR_BG, overflow: 'hidden' }}>
      {/* Logo */}
      <Box sx={{ px: 2.5, py: 2.5, display: 'flex', alignItems: 'center', gap: 1.5, borderBottom: `1px solid ${BORDER_COLOR}` }}>
        <Box sx={{ width: 36, height: 36, borderRadius: '10px', bgcolor: ACTIVE_BG, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, color: '#fff', fontSize: 16 }}>R</Box>
        <Box>
          <Typography sx={{ color: '#fff', fontWeight: 800, fontSize: 15, lineHeight: 1.2 }}>ROI</Typography>
          <Typography sx={{ color: TEXT_MUTED, fontSize: 10, letterSpacing: 1.5, textTransform: 'uppercase' }}>Investments</Typography>
        </Box>
      </Box>

      {/* Admin profile */}
      <Box sx={{ px: 2, py: 1.5, display: 'flex', alignItems: 'center', gap: 1.5, borderBottom: `1px solid ${BORDER_COLOR}` }}>
        <Box sx={{ position: 'relative' }}>
          <Avatar sx={{ width: 36, height: 36, bgcolor: ACTIVE_BG, fontSize: 14 }}>{user?.username?.[0]?.toUpperCase() || 'A'}</Avatar>
          <Box sx={{ position: 'absolute', bottom: 1, right: 1, width: 8, height: 8, borderRadius: '50%', bgcolor: '#22c55e', border: '1.5px solid ' + SIDEBAR_BG }} />
        </Box>
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Typography sx={{ color: '#fff', fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.username || 'Admin'}</Typography>
          <Typography sx={{ color: '#22c55e', fontSize: 11 }}>● Online</Typography>
        </Box>
      </Box>

      {/* Nav */}
      <Box sx={{ flex: 1, overflowY: 'auto', py: 1, '&::-webkit-scrollbar': { width: 4 }, '&::-webkit-scrollbar-thumb': { bgcolor: 'rgba(255,255,255,0.1)', borderRadius: 2 } }}>
        {liveNavGroups.map(group => (
          <Box key={group.label} sx={{ mb: 0.5 }}>
            <Typography sx={{ px: 3, py: 0.8, fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,0.25)', letterSpacing: 1.2, textTransform: 'uppercase' }}>
              {group.label}
            </Typography>
            <List disablePadding>
              {group.items.map(item => <NavItemRow key={item.path || item.text} item={item} />)}
            </List>
          </Box>
        ))}
      </Box>

      {/* View Site */}
      <Box sx={{ p: 2, borderTop: `1px solid ${BORDER_COLOR}` }}>
        <ListItemButton sx={{ borderRadius: '8px', color: TEXT_MUTED, '&:hover': { bgcolor: HOVER_BG, color: '#fff' }, py: 0.8 }}>
          <ListItemIcon sx={{ minWidth: 32, color: 'inherit' }}><Language fontSize="small" /></ListItemIcon>
          <ListItemText primary="View Site" primaryTypographyProps={{ fontSize: 13 }} />
        </ListItemButton>
      </Box>
    </Box>
  )

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: DARK_BG }}>
      {/* Sidebar */}
      <Drawer
        variant="permanent"
        open={drawerOpen}
        sx={{
          width: drawerOpen ? DRAWER_WIDTH : 0,
          flexShrink: 0,
          '& .MuiDrawer-paper': {
            width: DRAWER_WIDTH,
            boxSizing: 'border-box',
            border: 'none',
            bgcolor: SIDEBAR_BG,
            transition: 'width 0.2s',
            overflow: 'hidden',
          },
        }}
      >
        {sidebar}
      </Drawer>

      {/* Main */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {/* Top bar */}
        <AppBar position="sticky" elevation={0} sx={{ bgcolor: '#161822', borderBottom: `1px solid ${BORDER_COLOR}`, zIndex: 1100 }}>
          <Toolbar sx={{ gap: 2, minHeight: '60px !important' }}>
            <IconButton size="small" onClick={() => setDrawerOpen(o => !o)} sx={{ color: TEXT_MUTED }}>
              <MenuIcon fontSize="small" />
            </IconButton>

            <Box sx={{ flex: 1 }}>
              <Typography sx={{ color: '#fff', fontWeight: 700, fontSize: 18, lineHeight: 1 }}>{currentPage}</Typography>
              <Typography sx={{ color: TEXT_MUTED, fontSize: 12 }}>Welcome back, {user?.role === 'super_admin' ? 'Super Admin' : 'Admin'}</Typography>
            </Box>

            {/* Search */}
            <Box sx={{ display: 'flex', alignItems: 'center', bgcolor: 'rgba(255,255,255,0.05)', borderRadius: '8px', px: 1.5, py: 0.5, gap: 1, border: `1px solid ${BORDER_COLOR}` }}>
              <Search sx={{ color: TEXT_MUTED, fontSize: 18 }} />
              <InputBase placeholder="Search anything..." sx={{ color: 'rgba(255,255,255,0.7)', fontSize: 13, width: 160 }} />
              <Typography sx={{ color: TEXT_MUTED, fontSize: 11, bgcolor: 'rgba(255,255,255,0.08)', px: 0.8, py: 0.2, borderRadius: '4px' }}>Ctrl+K</Typography>
            </Box>

            {/* Notifications */}
            <IconButton size="small" sx={{ color: TEXT_MUTED }}>
              <Badge badgeContent={pendingDeposits + pendingWithdrawals || undefined} color="error" sx={{ '& .MuiBadge-badge': { fontSize: 10, minWidth: 16, height: 16 } }}>
                <Notifications fontSize="small" />
              </Badge>
            </IconButton>

            {/* Messages */}
            <IconButton size="small" sx={{ color: TEXT_MUTED }}>
              <Badge badgeContent={openTickets || undefined} color="warning" sx={{ '& .MuiBadge-badge': { fontSize: 10, minWidth: 16, height: 16 } }}>
                <SupportAgent fontSize="small" />
              </Badge>
            </IconButton>

            {/* Language */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, cursor: 'pointer', color: TEXT_MUTED, '&:hover': { color: '#fff' } }}>
              <Typography sx={{ fontSize: 18 }}>🇬🇧</Typography>
              <Typography sx={{ fontSize: 12 }}>English</Typography>
            </Box>

            {/* Profile */}
            <Box
              onClick={e => setAnchorEl(e.currentTarget)}
              sx={{ display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer', bgcolor: 'rgba(255,255,255,0.05)', borderRadius: '8px', px: 1.5, py: 0.5, border: `1px solid ${BORDER_COLOR}`, '&:hover': { bgcolor: 'rgba(255,255,255,0.08)' } }}
            >
              <Avatar sx={{ width: 28, height: 28, bgcolor: ACTIVE_BG, fontSize: 12 }}>{user?.username?.[0]?.toUpperCase() || 'A'}</Avatar>
              <Box>
                <Typography sx={{ color: '#fff', fontSize: 12, fontWeight: 600, lineHeight: 1.2 }}>{user?.username || 'Admin'}</Typography>
                <Typography sx={{ color: TEXT_MUTED, fontSize: 10 }}>{user?.role === 'super_admin' ? 'Super Admin' : 'Admin'}</Typography>
              </Box>
            </Box>
          </Toolbar>
        </AppBar>

        {/* Page content */}
        <Box sx={{ flex: 1, p: 3, overflow: 'auto' }}>
          {children}
        </Box>
      </Box>

      {/* Profile menu */}
      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}
        PaperProps={{ sx: { bgcolor: '#1e2030', border: `1px solid ${BORDER_COLOR}`, color: '#fff', minWidth: 180 } }}>
        <MenuItem onClick={() => { router.push('/dashboard/settings'); setAnchorEl(null) }} sx={{ color: TEXT_MUTED, fontSize: 13 }}>
          <ListItemIcon sx={{ color: TEXT_MUTED }}><Person fontSize="small" /></ListItemIcon>
          Profile
        </MenuItem>
        <MenuItem onClick={() => { router.push('/dashboard/settings'); setAnchorEl(null) }} sx={{ color: TEXT_MUTED, fontSize: 13 }}>
          <ListItemIcon sx={{ color: TEXT_MUTED }}><Settings fontSize="small" /></ListItemIcon>
          Settings
        </MenuItem>
        <Divider sx={{ borderColor: BORDER_COLOR }} />
        <MenuItem onClick={logout} sx={{ color: '#f87171', fontSize: 13 }}>
          <ListItemIcon sx={{ color: '#f87171' }}><Logout fontSize="small" /></ListItemIcon>
          Logout
        </MenuItem>
      </Menu>
    </Box>
  )
}
