'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  CircularProgress,
  Alert,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Tabs,
  Tab
} from '@mui/material'
import {
  TrendingUp,
  People,
  Payment,
  Public,
  GetApp,
  Assessment
} from '@mui/icons-material'
import { Line, Bar, Doughnut, Pie } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js'
import { useTranslation } from 'react-i18next'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'
import { apiService } from '@/services/api'
import { formatCurrency } from '@/utils/currency'

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
)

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
      id={`analytics-tabpanel-${index}`}
      aria-labelledby={`analytics-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ p: 3 }}>{children}</Box>}
    </div>
  )
}

export default function AnalyticsPage() {
  const { t } = useTranslation()
  const [tabValue, setTabValue] = useState(0)
  const [period, setPeriod] = useState('monthly')
  const [months, setMonths] = useState(12)

  const { data: revenueAnalytics, isLoading: revenueLoading } = useQuery({
    queryKey: ['revenueAnalytics', period, months],
    queryFn: () => apiService.getRevenueAnalytics(period, months),
  })

  const { data: userGrowthAnalytics, isLoading: userGrowthLoading } = useQuery({
    queryKey: ['userGrowthAnalytics', period, months],
    queryFn: () => apiService.getUserGrowthAnalytics(period, months),
  })

  const { data: paymentAnalytics, isLoading: paymentLoading } = useQuery({
    queryKey: ['paymentAnalytics'],
    queryFn: () => apiService.getPaymentMethodAnalytics(),
  })

  const { data: geographicAnalytics, isLoading: geoLoading } = useQuery({
    queryKey: ['geographicAnalytics'],
    queryFn: () => apiService.getGeographicAnalytics(),
  })

  const { data: roiAnalytics, isLoading: roiLoading } = useQuery({
    queryKey: ['roiAnalytics'],
    queryFn: () => apiService.getROIAnalytics(),
  })

  const { data: topPlans, isLoading: plansLoading } = useQuery({
    queryKey: ['topPlans'],
    queryFn: () => apiService.getTopPerformingPlans(),
  })

  const handleTabChange = (event: React.SyntheticEvent, newValue: number) => {
    setTabValue(newValue)
  }

  const handleExport = async (type: string) => {
    try {
      await apiService.exportAnalyticsData(type, 'csv')
    } catch (error) {
      console.error('Export failed:', error)
    }
  }

  const revenueChartData = {
    labels: revenueAnalytics?.data?.map(item => item._id) || [],
    datasets: [
      {
        label: 'Revenue',
        data: revenueAnalytics?.data?.map(item => item.revenue) || [],
        borderColor: 'rgb(75, 192, 192)',
        backgroundColor: 'rgba(75, 192, 192, 0.2)',
        tension: 0.4,
      },
      {
        label: 'Transactions',
        data: revenueAnalytics?.data?.map(item => item.transactions) || [],
        borderColor: 'rgb(255, 99, 132)',
        backgroundColor: 'rgba(255, 99, 132, 0.2)',
        tension: 0.4,
      },
    ],
  }

  const userGrowthChartData = {
    labels: userGrowthAnalytics?.data?.map(item => item._id) || [],
    datasets: [
      {
        label: 'New Users',
        data: userGrowthAnalytics?.data?.map(item => item.newUsers) || [],
        backgroundColor: 'rgba(54, 162, 235, 0.6)',
        borderColor: 'rgba(54, 162, 235, 1)',
        borderWidth: 1,
      },
    ],
  }

  const paymentMethodChartData = {
    labels: paymentAnalytics?.data?.map(item => item._id) || [],
    datasets: [
      {
        data: paymentAnalytics?.data?.map(item => item.totalAmount) || [],
        backgroundColor: [
          'rgba(255, 99, 132, 0.6)',
          'rgba(54, 162, 235, 0.6)',
          'rgba(255, 205, 86, 0.6)',
          'rgba(75, 192, 192, 0.6)',
          'rgba(153, 102, 255, 0.6)',
        ],
      },
    ],
  }

  const geographicChartData = {
    labels: geographicAnalytics?.data?.map(item => item.country) || [],
    datasets: [
      {
        label: 'Revenue by Country',
        data: geographicAnalytics?.data?.map(item => item.totalAmount) || [],
        backgroundColor: 'rgba(153, 102, 255, 0.6)',
        borderColor: 'rgba(153, 102, 255, 1)',
        borderWidth: 1,
      },
    ],
  }

  if (revenueLoading || userGrowthLoading || paymentLoading) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <Box display="flex" justifyContent="center" alignItems="center" minHeight="400px">
            <CircularProgress size={60} />
          </Box>
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ flexGrow: 1, p: 3 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
            <Typography variant="h4" fontWeight="bold">
              {t('analytics.title') || 'Analytics Dashboard'}
            </Typography>
            <Box display="flex" gap={2}>
              <FormControl size="small" sx={{ minWidth: 120 }}>
                <InputLabel>Period</InputLabel>
                <Select value={period} onChange={(e) => setPeriod(e.target.value)}>
                  <MenuItem value="monthly">Monthly</MenuItem>
                  <MenuItem value="weekly">Weekly</MenuItem>
                  <MenuItem value="daily">Daily</MenuItem>
                </Select>
              </FormControl>
              <FormControl size="small" sx={{ minWidth: 120 }}>
                <InputLabel>Months</InputLabel>
                <Select value={months} onChange={(e) => setMonths(Number(e.target.value))}>
                  <MenuItem value={3}>3 Months</MenuItem>
                  <MenuItem value={6}>6 Months</MenuItem>
                  <MenuItem value={12}>12 Months</MenuItem>
                  <MenuItem value={24}>24 Months</MenuItem>
                </Select>
              </FormControl>
            </Box>
          </Box>

          {/* ROI Summary Cards */}
          {!roiLoading && roiAnalytics?.data && (
            <Grid container spacing={3} mb={3}>
              <Grid item xs={12} sm={6} md={3}>
                <Card>
                  <CardContent>
                    <Box display="flex" alignItems="center" justifyContent="space-between">
                      <Box>
                        <Typography color="textSecondary" gutterBottom>
                          Total Investments
                        </Typography>
                        <Typography variant="h5" fontWeight="bold">
                          {formatCurrency(roiAnalytics.data.totalInvestments)}
                        </Typography>
                      </Box>
                      <TrendingUp color="primary" sx={{ fontSize: 40 }} />
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Card>
                  <CardContent>
                    <Box display="flex" alignItems="center" justifyContent="space-between">
                      <Box>
                        <Typography color="textSecondary" gutterBottom>
                          Total Withdrawals
                        </Typography>
                        <Typography variant="h5" fontWeight="bold">
                          {formatCurrency(roiAnalytics.data.totalWithdrawals)}
                        </Typography>
                      </Box>
                      <Payment color="success" sx={{ fontSize: 40 }} />
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Card>
                  <CardContent>
                    <Box display="flex" alignItems="center" justifyContent="space-between">
                      <Box>
                        <Typography color="textSecondary" gutterBottom>
                          Net Profit
                        </Typography>
                        <Typography variant="h5" fontWeight="bold" color={roiAnalytics.data.netProfit >= 0 ? 'success.main' : 'error.main'}>
                          {formatCurrency(roiAnalytics.data.netProfit)}
                        </Typography>
                      </Box>
                      <Assessment color={roiAnalytics.data.netProfit >= 0 ? 'success' : 'error'} sx={{ fontSize: 40 }} />
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <Card>
                  <CardContent>
                    <Box display="flex" alignItems="center" justifyContent="space-between">
                      <Box>
                        <Typography color="textSecondary" gutterBottom>
                          ROI
                        </Typography>
                        <Typography variant="h5" fontWeight="bold" color={roiAnalytics.data.roi >= 0 ? 'success.main' : 'error.main'}>
                          {roiAnalytics.data.roi.toFixed(2)}%
                        </Typography>
                      </Box>
                      <TrendingUp color={roiAnalytics.data.roi >= 0 ? 'success' : 'error'} sx={{ fontSize: 40 }} />
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          )}

          <Box sx={{ borderBottom: 1, borderColor: 'divider' }}>
            <Tabs value={tabValue} onChange={handleTabChange} aria-label="analytics tabs">
              <Tab label="Revenue & Growth" />
              <Tab label="Payment Methods" />
              <Tab label="Geographic" />
              <Tab label="Top Plans" />
            </Tabs>
          </Box>

          <TabPanel value={tabValue} index={0}>
            <Grid container spacing={3}>
              <Grid item xs={12} md={8}>
                <Card>
                  <CardContent>
                    <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                      <Typography variant="h6">Revenue Trends</Typography>
                      <Button
                        variant="outlined"
                        startIcon={<GetApp />}
                        onClick={() => handleExport('revenue')}
                        size="small"
                      >
                        Export CSV
                      </Button>
                    </Box>
                    <Box sx={{ height: 400 }}>
                      <Line
                        data={revenueChartData}
                        options={{
                          responsive: true,
                          maintainAspectRatio: false,
                          plugins: {
                            legend: { position: 'top' },
                          },
                        }}
                      />
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} md={4}>
                <Card>
                  <CardContent>
                    <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                      <Typography variant="h6">User Growth</Typography>
                      <Button
                        variant="outlined"
                        startIcon={<GetApp />}
                        onClick={() => handleExport('users')}
                        size="small"
                      >
                        Export CSV
                      </Button>
                    </Box>
                    <Box sx={{ height: 400 }}>
                      <Bar
                        data={userGrowthChartData}
                        options={{
                          responsive: true,
                          maintainAspectRatio: false,
                          plugins: {
                            legend: { position: 'top' },
                          },
                        }}
                      />
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </TabPanel>

          <TabPanel value={tabValue} index={1}>
            <Grid container spacing={3}>
              <Grid item xs={12} md={6}>
                <Card>
                  <CardContent>
                    <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                      <Typography variant="h6">Payment Methods Distribution</Typography>
                      <Button
                        variant="outlined"
                        startIcon={<GetApp />}
                        onClick={() => handleExport('payments')}
                        size="small"
                      >
                        Export CSV
                      </Button>
                    </Box>
                    <Box sx={{ height: 400 }}>
                      <Doughnut
                        data={paymentMethodChartData}
                        options={{
                          responsive: true,
                          maintainAspectRatio: false,
                        }}
                      />
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12} md={6}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Payment Method Details
                    </Typography>
                    <TableContainer>
                      <Table>
                        <TableHead>
                          <TableRow>
                            <TableCell>Method</TableCell>
                            <TableCell align="right">Total Amount</TableCell>
                            <TableCell align="right">Transactions</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {paymentAnalytics?.data?.map((item) => (
                            <TableRow key={item._id}>
                              <TableCell>{item._id}</TableCell>
                              <TableCell align="right">{formatCurrency(item.totalAmount)}</TableCell>
                              <TableCell align="right">{item.count}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </TabPanel>

          <TabPanel value={tabValue} index={2}>
            <Grid container spacing={3}>
              <Grid item xs={12}>
                <Card>
                  <CardContent>
                    <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                      <Typography variant="h6">Revenue by Country</Typography>
                      <Button
                        variant="outlined"
                        startIcon={<GetApp />}
                        onClick={() => handleExport('geographic')}
                        size="small"
                      >
                        Export CSV
                      </Button>
                    </Box>
                    <Box sx={{ height: 400 }}>
                      <Bar
                        data={geographicChartData}
                        options={{
                          responsive: true,
                          maintainAspectRatio: false,
                          plugins: {
                            legend: { position: 'top' },
                          },
                        }}
                      />
                    </Box>
                  </CardContent>
                </Card>
              </Grid>
              <Grid item xs={12}>
                <Card>
                  <CardContent>
                    <Typography variant="h6" gutterBottom>
                      Geographic Details
                    </Typography>
                    <TableContainer>
                      <Table>
                        <TableHead>
                          <TableRow>
                            <TableCell>Country</TableCell>
                            <TableCell align="right">Total Revenue</TableCell>
                            <TableCell align="right">Users</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {geographicAnalytics?.data?.map((item) => (
                            <TableRow key={item.country}>
                              <TableCell>{item.country}</TableCell>
                              <TableCell align="right">{formatCurrency(item.totalAmount)}</TableCell>
                              <TableCell align="right">{item.userCount}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </TabPanel>

          <TabPanel value={tabValue} index={3}>
            <Grid container spacing={3}>
              <Grid item xs={12}>
                <Card>
                  <CardContent>
                    <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
                      <Typography variant="h6">Top Performing Plans</Typography>
                      <Button
                        variant="outlined"
                        startIcon={<GetApp />}
                        onClick={() => handleExport('plans')}
                        size="small"
                      >
                        Export CSV
                      </Button>
                    </Box>
                    <TableContainer>
                      <Table>
                        <TableHead>
                          <TableRow>
                            <TableCell>Plan Name</TableCell>
                            <TableCell align="right">Total Revenue</TableCell>
                            <TableCell align="right">Transactions</TableCell>
                            <TableCell align="right">Unique Users</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {topPlans?.data?.map((plan) => (
                            <TableRow key={plan.planId}>
                              <TableCell>{plan.planName || `Plan ${plan.planId}`}</TableCell>
                              <TableCell align="right">{formatCurrency(plan.totalRevenue)}</TableCell>
                              <TableCell align="right">{plan.transactionCount}</TableCell>
                              <TableCell align="right">{plan.uniqueUsers}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </CardContent>
                </Card>
              </Grid>
            </Grid>
          </TabPanel>
        </Box>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
