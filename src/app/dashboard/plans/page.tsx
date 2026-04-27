'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Box,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Grid,
  TextField,
  Typography,
  CircularProgress,
  Alert,
  Chip,
  Switch,
  FormControlLabel,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  IconButton,
} from '@mui/material'
import { Plus, Edit, Trash2 } from 'lucide-react'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'
import { apiService, Plan } from '@/services/api'

export default function PlansPage() {
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    minAmount: 0,
    maxAmount: 0,
    duration: 0,
    interestRate: 0,
    isActive: true,
  })
  const queryClient = useQueryClient()

  const { data: plansData, isLoading, error } = useQuery({
    queryKey: ['plans'],
    queryFn: () => apiService.getPlans(),
    refetchInterval: 60000,
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => apiService.createPlan(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['plans'] })
      handleCloseDialog()
    },
  })

  const updateMutation = useMutation({
    mutationFn: (data: any) => apiService.updatePlan(editingPlan!._id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['plans'] })
      handleCloseDialog()
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiService.deletePlan(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['plans'] })
    },
  })

  const handleOpenDialog = (plan?: Plan) => {
    if (plan) {
      setEditingPlan(plan)
      setFormData({
        name: plan.name,
        description: plan.description ?? '',
        minAmount: plan.min_amount ?? plan.minAmount ?? 0,
        maxAmount: plan.max_amount ?? plan.maxAmount ?? 0,
        duration: plan.duration_days ?? plan.duration ?? 0,
        interestRate: plan.daily_profit_percentage ?? plan.interestRate ?? 0,
        isActive: plan.is_active ?? plan.isActive ?? true,
      })
    } else {
      setEditingPlan(null)
      setFormData({
        name: '',
        description: '',
        minAmount: 0,
        maxAmount: 0,
        duration: 0,
        interestRate: 0,
        isActive: true,
      })
    }
    setDialogOpen(true)
  }

  const handleCloseDialog = () => {
    setDialogOpen(false)
    setEditingPlan(null)
  }

  const handleSavePlan = async () => {
    // Map frontend field names to backend field names
    const payload = {
      name: formData.name,
      description: formData.description,
      min_amount: formData.minAmount,
      max_amount: formData.maxAmount,
      duration_days: formData.duration,
      daily_profit_percentage: formData.interestRate,
      is_active: formData.isActive,
    }
    try {
      if (editingPlan) {
        await updateMutation.mutateAsync(payload)
      } else {
        await createMutation.mutateAsync(payload)
      }
    } catch (error) {
      console.error('Error saving plan:', error)
    }
  }

  if (isLoading) {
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

  const plans = plansData?.data || []

  return (
    <ProtectedRoute requireSuperAdmin>
      <DashboardLayout>
        <Box sx={{ flexGrow: 1, p: 3 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center" mb={3}>
            <h1 style={{ margin: 0 }}>Investment Plans</h1>
            <Button
              variant="contained"
              startIcon={<Plus size={18} />}
              onClick={() => handleOpenDialog()}
            >
              Create Plan
            </Button>
          </Box>

          {error && <Alert severity="error">Failed to load plans</Alert>}

          {plans.length === 0 ? (
            <Card>
              <CardContent sx={{ textAlign: 'center', py: 5 }}>
                <Typography color="textSecondary">No plans created yet</Typography>
              </CardContent>
            </Card>
          ) : (
            <TableContainer component={Paper}>
              <Table>
                <TableHead sx={{ backgroundColor: '#f5f5f5' }}>
                  <TableRow>
                    <TableCell><strong>Name</strong></TableCell>
                    <TableCell><strong>Min - Max</strong></TableCell>
                    <TableCell><strong>Duration (days)</strong></TableCell>
                    <TableCell><strong>Interest Rate</strong></TableCell>
                    <TableCell><strong>Status</strong></TableCell>
                    <TableCell><strong>Description</strong></TableCell>
                    <TableCell align="center"><strong>Actions</strong></TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(plansData?.data || []).map((plan: Plan) => (
                    <TableRow key={plan._id} hover>
                      <TableCell><strong>{plan.name}</strong></TableCell>
                      <TableCell>
                        €{(plan.min_amount ?? plan.minAmount ?? 0).toLocaleString()} — €{(plan.max_amount ?? plan.maxAmount ?? 0).toLocaleString()}
                      </TableCell>
                      <TableCell>{plan.duration_days ?? plan.duration} days</TableCell>
                      <TableCell>{plan.daily_profit_percentage ?? plan.interestRate}% / day</TableCell>
                      <TableCell>
                        <Chip
                          label={(plan.is_active ?? plan.isActive) ? 'Active' : 'Inactive'}
                          color={(plan.is_active ?? plan.isActive) ? 'success' : 'default'}
                          size="small"
                        />
                      </TableCell>
                      <TableCell sx={{ maxWidth: 200 }}>{plan.description}</TableCell>
                      <TableCell align="center">
                        <IconButton
                          size="small"
                          onClick={() => handleOpenDialog(plan)}
                          title="Edit"
                        >
                          <Edit size={18} />
                        </IconButton>
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => deleteMutation.mutate(plan._id)}
                          disabled={deleteMutation.isPending}
                          title="Delete"
                        >
                          <Trash2 size={18} />
                        </IconButton>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          {/* Create/Edit Dialog */}
          <Dialog open={dialogOpen} onClose={handleCloseDialog} maxWidth="sm" fullWidth>
            <DialogTitle>{editingPlan ? 'Edit Plan' : 'Create New Plan'}</DialogTitle>
            <DialogContent sx={{ pt: 2 }}>
              <Box display="flex" flexDirection="column" gap={2}>
                <TextField
                  fullWidth
                  label="Plan Name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
                <TextField
                  fullWidth
                  label="Description"
                  multiline
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                />
                <TextField
                  fullWidth
                  label="Minimum Amount (₦)"
                  type="number"
                  value={formData.minAmount || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, minAmount: e.target.value === '' ? 0 : parseFloat(e.target.value) })
                  }
                />
                <TextField
                  fullWidth
                  label="Maximum Amount (₦)"
                  type="number"
                  value={formData.maxAmount || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, maxAmount: e.target.value === '' ? 0 : parseFloat(e.target.value) })
                  }
                />
                <TextField
                  fullWidth
                  label="Duration (days)"
                  type="number"
                  value={formData.duration || ''}
                  onChange={(e) => setFormData({ ...formData, duration: e.target.value === '' ? 0 : parseInt(e.target.value) })}
                />
                <TextField
                  fullWidth
                  label="Interest Rate (%)"
                  type="number"
                  inputProps={{ step: '0.1' }}
                  value={formData.interestRate || ''}
                  onChange={(e) =>
                    setFormData({ ...formData, interestRate: e.target.value === '' ? 0 : parseFloat(e.target.value) })
                  }
                />
                <FormControlLabel
                  control={
                    <Switch
                      checked={formData.isActive}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    />
                  }
                  label="Active"
                />
              </Box>
            </DialogContent>
            <DialogActions>
              <Button onClick={handleCloseDialog}>Cancel</Button>
              <Button
                onClick={handleSavePlan}
                variant="contained"
                disabled={createMutation.isPending || updateMutation.isPending}
              >
                {createMutation.isPending || updateMutation.isPending ? 'Saving...' : 'Save'}
              </Button>
            </DialogActions>
          </Dialog>
        </Box>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
