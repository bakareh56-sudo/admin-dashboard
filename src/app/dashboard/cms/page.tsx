'use client'

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import {
  Box, Paper, Typography, Tabs, Tab, Button, Dialog, DialogTitle,
  DialogContent, DialogActions, TextField, CircularProgress, Alert,
  Snackbar, Table, TableBody, TableCell, TableContainer, TableHead,
  TableRow, Chip, IconButton, Switch, FormControlLabel,
} from '@mui/material'
import { Plus, Edit, Trash2 } from 'lucide-react'
import ProtectedRoute from '@/components/ProtectedRoute'
import DashboardLayout from '@/components/DashboardLayout'

const api = axios.create({ baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1' })
api.interceptors.request.use(cfg => {
  const token = localStorage.getItem('admin_token')
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

interface CMSItem { _id: string; title: string; content: string; slug?: string; is_published?: boolean; created_at: string }

function CMSTab({ type, label }: { type: string; label: string }) {
  const [dialog, setDialog] = useState<'create' | 'edit' | null>(null)
  const [selected, setSelected] = useState<CMSItem | null>(null)
  const [form, setForm] = useState({ title: '', content: '', slug: '', is_published: true })
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' })
  const queryClient = useQueryClient()

  // Map tab type to correct backend endpoint and response key
  const endpointMap: Record<string, { url: string; key: string }> = {
    blog:          { url: '/admin/content/blog',    key: 'posts' },
    faqs:          { url: '/cms/faqs',              key: 'faqs' },
    announcements: { url: '/cms/announcements',     key: 'announcements' },
    pages:         { url: '/cms/admin/pages',       key: 'pages' },
  }
  const ep = endpointMap[type] || { url: `/cms/${type}`, key: type }

  const { data, isLoading } = useQuery({
    queryKey: ['cms', type],
    queryFn: () => api.get(ep.url).then(r => r.data),
  })

  // Mutation endpoints per type
  const createUrl = type === 'faqs' ? '/cms/admin/faqs'
    : type === 'announcements' ? '/cms/admin/announcements'
    : type === 'pages' ? `/cms/admin/pages/${form.slug || 'new'}`
    : `/admin/content/${type}`

  const updateUrl = (id: string) => type === 'faqs' ? `/cms/admin/faqs/${id}`
    : type === 'pages' ? `/cms/admin/pages/${selected?.slug || id}`
    : `/admin/content/${type}/${id}`

  const deleteUrl = (id: string) => type === 'faqs' ? `/cms/admin/faqs/${id}`
    : type === 'announcements' ? `/cms/admin/announcements/${id}`
    : type === 'pages' ? `/cms/admin/pages/${id}`
    : `/admin/content/${type}/${id}`

  const createMutation = useMutation({
    mutationFn: (body: typeof form) => type === 'pages'
      ? api.put(createUrl, body)
      : api.post(createUrl, body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cms', type] })
      setSnackbar({ open: true, message: `${label} created`, severity: 'success' })
      setDialog(null)
      setForm({ title: '', content: '', slug: '', is_published: true })
    },
    onError: (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Failed', severity: 'error' }),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, body }: { id: string; body: typeof form }) => api.put(updateUrl(id), body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cms', type] })
      setSnackbar({ open: true, message: `${label} updated`, severity: 'success' })
      setDialog(null)
    },
    onError: (e: any) => setSnackbar({ open: true, message: e.response?.data?.message || 'Failed', severity: 'error' }),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.delete(deleteUrl(id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cms', type] })
      setSnackbar({ open: true, message: `${label} deleted`, severity: 'success' })
    },
  })

  const openEdit = (item: CMSItem) => {
    setSelected(item)
    setForm({ title: item.title, content: item.content, slug: item.slug || '', is_published: item.is_published ?? true })
    setDialog('edit')
  }

  const raw = data?.data || data || {}
  const items: CMSItem[] = Array.isArray(raw)
    ? raw
    : raw[ep.key] || raw.posts || raw.pages || raw.faqs || raw.announcements || raw.items || []

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mb: 2 }}>
        <Button variant="contained" startIcon={<Plus size={16} />}
          onClick={() => { setForm({ title: '', content: '', slug: '', is_published: true }); setDialog('create') }}>
          Add {label}
        </Button>
      </Box>

      {isLoading ? <CircularProgress /> : (
        <TableContainer component={Paper}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>Title</TableCell>
                <TableCell>Published</TableCell>
                <TableCell>Created</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map(item => (
                <TableRow key={item._id} hover>
                  <TableCell>{item.title}</TableCell>
                  <TableCell>
                    <Chip label={item.is_published ? 'Published' : 'Draft'} color={item.is_published ? 'success' : 'default'} size="small" />
                  </TableCell>
                  <TableCell>{new Date(item.created_at).toLocaleDateString()}</TableCell>
                  <TableCell>
                    <IconButton size="small" onClick={() => openEdit(item)}><Edit size={16} /></IconButton>
                    <IconButton size="small" color="error" onClick={() => deleteMutation.mutate(item._id)}><Trash2 size={16} /></IconButton>
                  </TableCell>
                </TableRow>
              ))}
              {!items.length && <TableRow><TableCell colSpan={4} align="center">No {label.toLowerCase()} found</TableCell></TableRow>}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <Dialog open={!!dialog} onClose={() => setDialog(null)} maxWidth="md" fullWidth>
        <DialogTitle>{dialog === 'create' ? `Create ${label}` : `Edit ${label}`}</DialogTitle>
        <DialogContent>
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
            <TextField label="Title" fullWidth value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} />
            {type !== 'faqs' && <TextField label="Slug (URL)" fullWidth value={form.slug} onChange={e => setForm(f => ({ ...f, slug: e.target.value }))} />}
            <TextField label="Content" fullWidth multiline rows={6} value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))} />
            <FormControlLabel
              control={<Switch checked={form.is_published} onChange={e => setForm(f => ({ ...f, is_published: e.target.checked }))} />}
              label="Published"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialog(null)}>Cancel</Button>
          <Button variant="contained" disabled={createMutation.isPending || updateMutation.isPending}
            onClick={() => {
              if (dialog === 'create') createMutation.mutate(form)
              else if (selected) updateMutation.mutate({ id: selected._id, body: form })
            }}>
            {createMutation.isPending || updateMutation.isPending ? <CircularProgress size={20} /> : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar open={snackbar.open} autoHideDuration={4000} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>
        <Alert severity={snackbar.severity} onClose={() => setSnackbar(s => ({ ...s, open: false }))}>{snackbar.message}</Alert>
      </Snackbar>
    </Box>
  )
}

export default function CMSPage() {
  const [tab, setTab] = useState(0)
  const tabs = [
    { label: 'Blog Posts', type: 'blog' },
    { label: 'FAQs', type: 'faqs' },
    { label: 'Announcements', type: 'announcements' },
    { label: 'Pages', type: 'pages' },
  ]

  return (
    <ProtectedRoute>
      <DashboardLayout>
        <Box sx={{ p: 3 }}>
          <Typography variant="h4" gutterBottom>Content Management (CMS)</Typography>
          <Paper sx={{ mb: 3 }}>
            <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable">
              {tabs.map(t => <Tab key={t.type} label={t.label} />)}
            </Tabs>
          </Paper>
          <CMSTab type={tabs[tab].type} label={tabs[tab].label} />
        </Box>
      </DashboardLayout>
    </ProtectedRoute>
  )
}
