'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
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
  TextField,
  InputAdornment,
  Chip,
  Alert,
  CircularProgress,
  Button,
  Tabs,
  Tab,
  Grid,
} from '@mui/material'
import { Search as SearchIcon, Block as BlockIcon, CheckCircle as UnblockIcon } from '@mui/icons-material'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'
import { apiService } from '@/services/api'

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
      id={`risk-tabpanel-${index}`}
      aria-labelledby={`risk-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  )
}

export default function RiskPage() {
  const { t } = useTranslation()
  const [searchTerm, setSearchTerm] = useState('')
  const [tabValue, setTabValue] = useState(0)
  const queryClient = useQueryClient()

  const { data: fraudAlerts, isLoading: alertsLoading } = useQuery({
    queryKey: ['fraud-alerts'],
    queryFn: () => apiService.getFraudAlerts(),
  })

  const { data: suspiciousActivities, isLoading: activitiesLoading } = useQuery({
    queryKey: ['suspicious-activities'],
    queryFn: () => apiService.getSuspiciousActivities(),
  })

  const blockUserMutation = useMutation({
    mutationFn: (userId: string) => apiService.blockUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fraud-alerts'] })
      queryClient.invalidateQueries({ queryKey: ['suspicious-activities'] })
    },
  })

  const unblockUserMutation = useMutation({
    mutationFn: (userId: string) => apiService.unblockUser(userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['fraud-alerts'] })
      queryClient.invalidateQueries({ queryKey: ['suspicious-activities'] })
    },
  })

  const filteredAlerts = fraudAlerts?.data?.filter((alert: any) =>
    alert.user?.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    alert.description?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || []

  const filteredActivities = suspiciousActivities?.data?.filter((activity: any) =>
    activity.user?.username?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    activity.description?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || []

  const handleBlockUser = (userId: string) => {
    if (window.confirm(t('risk.blockUser') + '?')) {
      blockUserMutation.mutate(userId)
    }
  }

  const handleUnblockUser = (userId: string) => {
    if (window.confirm(t('risk.unblockUser') + '?')) {
      unblockUserMutation.mutate(userId)
    }
  }

  const getRiskColor = (level: string) => {
    switch (level.toLowerCase()) {
      case 'low': return 'success'
      case 'medium': return 'warning'
      case 'high': return 'error'
      case 'critical': return 'error'
      default: return 'default'
    }
  }

  if (alertsLoading || activitiesLoading) {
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
          <Typography variant="h4" gutterBottom>
            {t('risk.title')}
          </Typography>

          <Card sx={{ mb: 3 }}>
            <CardContent>
              <TextField
                fullWidth
                placeholder={t('risk.fraudAlerts')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment>,
                }}
              />
            </CardContent>
          </Card>

          <Card>
            <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
              <Tabs value={tabValue} onChange={(_, newValue) => setTabValue(newValue)}>
                <Tab label={t('risk.fraudAlerts')} />
                <Tab label={t('risk.suspiciousActivities')} />
              </Tabs>
            </Box>

            <TabPanel value={tabValue} index={0}>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>{t('common.name')}</TableCell>
                      <TableCell>{t('risk.riskLevel')}</TableCell>
                      <TableCell>{t('common.description')}</TableCell>
                      <TableCell>{t('common.date')}</TableCell>
                      <TableCell>{t('common.actions')}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredAlerts.map((alert: any) => (
                      <TableRow key={alert._id}>
                        <TableCell>{alert.user?.username}</TableCell>
                        <TableCell>
                          <Chip
                            label={t(`risk.${alert.riskLevel}`)}
                            color={getRiskColor(alert.riskLevel)}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>{alert.description}</TableCell>
                        <TableCell>{new Date(alert.createdAt).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <Button
                            size="small"
                            variant="outlined"
                            color="error"
                            startIcon={<BlockIcon />}
                            onClick={() => handleBlockUser(alert.user._id)}
                            disabled={blockUserMutation.isPending}
                          >
                            {t('risk.blockUser')}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </TabPanel>

            <TabPanel value={tabValue} index={1}>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>{t('common.name')}</TableCell>
                      <TableCell>{t('risk.riskLevel')}</TableCell>
                      <TableCell>{t('common.description')}</TableCell>
                      <TableCell>{t('common.amount')}</TableCell>
                      <TableCell>{t('common.date')}</TableCell>
                      <TableCell>{t('common.actions')}</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {filteredActivities.map((activity: any) => (
                      <TableRow key={activity._id}>
                        <TableCell>{activity.user?.username}</TableCell>
                        <TableCell>
                          <Chip
                            label={t(`risk.${activity.riskLevel}`)}
                            color={getRiskColor(activity.riskLevel)}
                            size="small"
                          />
                        </TableCell>
                        <TableCell>{activity.description}</TableCell>
                        <TableCell>€{activity.amount?.toLocaleString()}</TableCell>
                        <TableCell>{new Date(activity.createdAt).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <Box sx={{ display: 'flex', gap: 1 }}>
                            <Button
                              size="small"
                              variant="outlined"
                              color="error"
                              startIcon={<BlockIcon />}
                              onClick={() => handleBlockUser(activity.user._id)}
                              disabled={blockUserMutation.isPending}
                            >
                              {t('risk.blockUser')}
                            </Button>
                            <Button
                              size="small"
                              variant="outlined"
                              color="success"
                              startIcon={<UnblockIcon />}
                              onClick={() => handleUnblockUser(activity.user._id)}
                              disabled={unblockUserMutation.isPending}
                            >
                              {t('risk.unblockUser')}
                            </Button>
                          </Box>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            </TabPanel>
          </Card>
        </Box>
      </DashboardLayout>
    </ProtectedRoute>
  )
}