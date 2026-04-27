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
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material'
import { Search as SearchIcon, Add as AddIcon, Edit as EditIcon, Delete as DeleteIcon } from '@mui/icons-material'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'
import { apiService } from '@/services/api'
import { formatCurrency } from '@/utils/currency'

export default function PlansPage() {
  const { t } = useTranslation()
  const [searchTerm, setSearchTerm] = useState('')
  const [planDialog, setPlanDialog] = useState<{ open: boolean; plan: any }>({ open: false, plan: null })
  const [planForm, setPlanForm] = useState({
    name: '',
    type: 'fixed',
    interestRate: 0,
    duration: 30,
    minInvestment: 0,
    maxInvestment: 0,
    active: true,
  })
  const queryClient = useQueryClient()

  const { data: plans, isLoading, error } = useQuery({
    queryKey: ['plans'],
    queryFn: () => apiService.getPlans(),
  })

  const createPlanMutation = useMutation({
    mutationFn: (planData: any) => apiService.createPlan(planData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['plans'] })
      setPlanDialog({ open: false, plan: null })
      resetForm()
    },
  })

  const updatePlanMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => apiService.updatePlan(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['plans'] })
      setPlanDialog({ open: false, plan: null })
      resetForm()
    },
  })

  const deletePlanMutation = useMutation({
    mutationFn: (id: string) => apiService.deletePlan(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['plans'] })
    },
  })

  const filteredPlans = plans?.data?.filter((plan: any) =>
    plan.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    plan.type?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || []

  const resetForm = () => {
    setPlanForm({
      name: '',
      type: 'fixed',
      interestRate: 0,
      duration: 30,
      minInvestment: 0,
      maxInvestment: 0,
      active: true,
    })
  }

  const handleOpenDialog = (plan?: any) => {
    if (plan) {
      setPlanForm({
        name: plan.name,
        type: plan.type,
        interestRate: plan.interestRate,
        duration: plan.duration,
        minInvestment: plan.minInvestment,
        maxInvestment: plan.maxInvestment,
        active: plan.active,
      })
      setPlanDialog({ open: true, plan })
    } else {
      resetForm()
      setPlanDialog({ open: true, plan: null })
    }
  }

  const handleSave = () => {
    if (planDialog.plan) {
      updatePlanMutation.mutate({ id: planDialog.plan._id, data: planForm })
    } else {
      createPlanMutation.mutate(planForm)
    }
  }

  const handleDelete = (plan: any) => {
    if (window.confirm(t('common.confirm'))) {
      deletePlanMutation.mutate(plan._id)
    }
  }

  if (isLoading) {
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

  if (error) {
    return (
      <ProtectedRoute>
        <DashboardLayout>
          <Alert severity="error">{t('common.error')}</Alert>
        </DashboardLayout>
      </ProtectedRoute>
    )
  }

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ p: 3 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="h4">
              {t('plans.title')}
            </Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => handleOpenDialog()}
            >
              {t('plans.addPlan')}
            </Button>
          </Box>

          <Card sx={{ mb: 3 }}>
            <CardContent>
              <TextField
                fullWidth
                placeholder={t('plans.planList')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                InputProps={{
                  startAdornment: <InputAdornment position="start"><SearchIcon /></InputAdornment>,
                }}
              />
            </CardContent>
          </Card>

          <Card>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>{t('plans.planName')}</TableCell>
                    <TableCell>{t('plans.planType')}</TableCell>
                    <TableCell>{t('plans.interestRate')}</TableCell>
                    <TableCell>{t('plans.duration')}</TableCell>
                    <TableCell>{t('plans.minimumInvestment')}</TableCell>
                    <TableCell>{t('plans.maximumInvestment')}</TableCell>
                    <TableCell>{t('common.status')}</TableCell>
                    <TableCell>{t('common.actions')}</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredPlans.map((plan: any) => (
                    <TableRow key={plan._id}>
                      <TableCell>{plan.name}</TableCell>
                      <TableCell>
                        <Chip
                          label={t(`plans.${plan.type}`)}
                          color="info"
                          size="small"
                        />
                      </TableCell>
                      <TableCell>{plan.interestRate}%</TableCell>
                      <TableCell>{plan.duration} days</TableCell>
                      <TableCell>{formatCurrency(plan.minInvestment)}</TableCell>
                      <TableCell>{formatCurrency(plan.maxInvestment)}</TableCell>
                      <TableCell>
                        <Chip
                          label={plan.active ? t('plans.active') : t('plans.inactive')}
                          color={plan.active ? 'success' : 'default'}
                          size="small"
                        />
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 1 }}>
                          <Button
                            size="small"
                            variant="outlined"
                            startIcon={<EditIcon />}
                            onClick={() => handleOpenDialog(plan)}
                          >
                            {t('common.edit')}
                          </Button>
                          <Button
                            size="small"
                            variant="outlined"
                            color="error"
                            startIcon={<DeleteIcon />}
                            onClick={() => handleDelete(plan)}
                          >
                            {t('common.delete')}
                          </Button>
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Card>

          {/* Plan Dialog */}
          <Dialog open={planDialog.open} onClose={() => setPlanDialog({ open: false, plan: null })} maxWidth="md" fullWidth>
            <DialogTitle>
              {planDialog.plan ? t('plans.editPlan') : t('plans.addPlan')}
            </DialogTitle>
            <DialogContent>
              <Grid container spacing={2} sx={{ mt: 1 }}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label={t('plans.planName')}
                    value={planForm.name}
                    onChange={(e) => setPlanForm(prev => ({ ...prev, name: e.target.value }))}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <FormControl fullWidth>
                    <InputLabel>{t('plans.planType')}</InputLabel>
                    <Select
                      value={planForm.type}
                      label={t('plans.planType')}
                      onChange={(e) => setPlanForm(prev => ({ ...prev, type: e.target.value }))}
                    >
                      <MenuItem value="fixed">Fixed</MenuItem>
                      <MenuItem value="flexible">Flexible</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label={t('plans.interestRate')}
                    type="number"
                    value={planForm.interestRate}
                    onChange={(e) => setPlanForm(prev => ({ ...prev, interestRate: Number(e.target.value) }))}
                    InputProps={{ endAdornment: '%' }}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label={t('plans.duration')}
                    type="number"
                    value={planForm.duration}
                    onChange={(e) => setPlanForm(prev => ({ ...prev, duration: Number(e.target.value) }))}
                    InputProps={{ endAdornment: 'days' }}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label={t('plans.minimumInvestment')}
                    type="number"
                    value={planForm.minInvestment}
                    onChange={(e) => setPlanForm(prev => ({ ...prev, minInvestment: Number(e.target.value) }))}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label={t('plans.maximumInvestment')}
                    type="number"
                    value={planForm.maxInvestment}
                    onChange={(e) => setPlanForm(prev => ({ ...prev, maxInvestment: Number(e.target.value) }))}
                  />
                </Grid>
              </Grid>
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setPlanDialog({ open: false, plan: null })}>
                {t('common.cancel')}
              </Button>
              <Button
                onClick={handleSave}
                variant="contained"
                disabled={createPlanMutation.isPending || updatePlanMutation.isPending}
              >
                {createPlanMutation.isPending || updatePlanMutation.isPending ? t('common.loading') : t('common.save')}
              </Button>
            </DialogActions>
          </Dialog>
        </Box>
      </DashboardLayout>
    </ProtectedRoute>
  )
}