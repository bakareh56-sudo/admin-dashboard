'use client'

import React, { useState, useEffect } from 'react'
import {
  Box,
  Typography,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Button,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Avatar,
  IconButton,
  Tooltip,
  Grid,
  Card,
  CardContent,
  Divider,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Alert,
  Snackbar,
  CircularProgress,
  Pagination,
  InputAdornment,
  Tabs,
  Tab
} from '@mui/material'
import {
  Search as SearchIcon,
  FilterList as FilterIcon,
  Reply as ReplyIcon,
  Assignment as AssignmentIcon,
  Close as CloseIcon,
  PriorityHigh as PriorityHighIcon,
  CheckCircle as CheckCircleIcon,
  Schedule as ScheduleIcon,
  Person as PersonIcon,
  Message as MessageIcon,
  Label as LabelIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { apiService } from '@/services/api'

interface SupportTicket {
  _id: string
  title: string
  description: string
  status: 'open' | 'in_progress' | 'waiting_for_user' | 'resolved' | 'closed'
  priority: 'low' | 'medium' | 'high' | 'urgent'
  category: string
  userId: string
  userEmail: string
  userName: string
  assignedTo?: string
  assignedToName?: string
  tags: string[]
  createdAt: string
  updatedAt: string
  replies: SupportReply[]
}

interface SupportReply {
  _id: string
  message: string
  authorId: string
  authorName: string
  authorRole: 'user' | 'admin' | 'super_admin'
  createdAt: string
}

interface SupportStats {
  total: number
  open: number
  inProgress: number
  resolved: number
  closed: number
  urgent: number
  high: number
  medium: number
  low: number
}

const SupportTicketsPage: React.FC = () => {
  const [page, setPage] = useState(1)
  const [limit] = useState(20)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [assignedFilter, setAssignedFilter] = useState('')
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null)
  const [replyDialogOpen, setReplyDialogOpen] = useState(false)
  const [assignDialogOpen, setAssignDialogOpen] = useState(false)
  const [statusDialogOpen, setStatusDialogOpen] = useState(false)
  const [priorityDialogOpen, setPriorityDialogOpen] = useState(false)
  const [replyMessage, setReplyMessage] = useState('')
  const [assignTo, setAssignTo] = useState('')
  const [newStatus, setNewStatus] = useState('')
  const [newPriority, setNewPriority] = useState('')
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' as 'success' | 'error' })
  const [activeTab, setActiveTab] = useState(0)

  const queryClient = useQueryClient()

  // Fetch tickets
  const { data: ticketsData, isLoading: ticketsLoading, refetch: refetchTickets } = useQuery({
    queryKey: ['support-tickets', page, search, statusFilter, priorityFilter, categoryFilter, assignedFilter],
    queryFn: () => apiService.getAllSupportTickets(page, limit, {
      ...(search && { userId: search }),
      ...(statusFilter && { status: statusFilter }),
      ...(priorityFilter && { priority: priorityFilter }),
      ...(categoryFilter && { category: categoryFilter }),
      ...(assignedFilter && { assignedTo: assignedFilter })
    })
  })

  // Fetch stats
  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ['support-stats'],
    queryFn: () => apiService.getSupportTicketStats()
  })

  // Mutations
  const replyMutation = useMutation({
    mutationFn: ({ ticketId, reply }: { ticketId: string; reply: string }) =>
      apiService.addTicketReply(ticketId, reply),
    onSuccess: () => {
      setSnackbar({ open: true, message: 'Reply sent successfully', severity: 'success' })
      setReplyDialogOpen(false)
      setReplyMessage('')
      queryClient.invalidateQueries({ queryKey: ['support-tickets'] })
      if (selectedTicket) {
        queryClient.invalidateQueries({ queryKey: ['support-ticket', selectedTicket._id] })
      }
    },
    onError: () => {
      setSnackbar({ open: true, message: 'Failed to send reply', severity: 'error' })
    }
  })

  const statusMutation = useMutation({
    mutationFn: ({ ticketId, status }: { ticketId: string; status: string }) =>
      apiService.updateTicketStatus(ticketId, status),
    onSuccess: () => {
      setSnackbar({ open: true, message: 'Status updated successfully', severity: 'success' })
      setStatusDialogOpen(false)
      queryClient.invalidateQueries({ queryKey: ['support-tickets'] })
      queryClient.invalidateQueries({ queryKey: ['support-stats'] })
    },
    onError: () => {
      setSnackbar({ open: true, message: 'Failed to update status', severity: 'error' })
    }
  })

  const priorityMutation = useMutation({
    mutationFn: ({ ticketId, priority }: { ticketId: string; priority: string }) =>
      apiService.updateTicketPriority(ticketId, priority),
    onSuccess: () => {
      setSnackbar({ open: true, message: 'Priority updated successfully', severity: 'success' })
      setPriorityDialogOpen(false)
      queryClient.invalidateQueries({ queryKey: ['support-tickets'] })
      queryClient.invalidateQueries({ queryKey: ['support-stats'] })
    },
    onError: () => {
      setSnackbar({ open: true, message: 'Failed to update priority', severity: 'error' })
    }
  })

  const assignMutation = useMutation({
    mutationFn: ({ ticketId, assignTo }: { ticketId: string; assignTo: string }) =>
      apiService.assignTicket(ticketId, assignTo),
    onSuccess: () => {
      setSnackbar({ open: true, message: 'Ticket assigned successfully', severity: 'success' })
      setAssignDialogOpen(false)
      queryClient.invalidateQueries({ queryKey: ['support-tickets'] })
    },
    onError: () => {
      setSnackbar({ open: true, message: 'Failed to assign ticket', severity: 'error' })
    }
  })

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'error'
      case 'in_progress': return 'warning'
      case 'waiting_for_user': return 'info'
      case 'resolved': return 'success'
      case 'closed': return 'default'
      default: return 'default'
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'error'
      case 'high': return 'warning'
      case 'medium': return 'info'
      case 'low': return 'success'
      default: return 'default'
    }
  }

  const handleReply = () => {
    if (selectedTicket && replyMessage.trim()) {
      replyMutation.mutate({ ticketId: selectedTicket._id, reply: replyMessage.trim() })
    }
  }

  const handleStatusUpdate = () => {
    if (selectedTicket && newStatus) {
      statusMutation.mutate({ ticketId: selectedTicket._id, status: newStatus })
    }
  }

  const handlePriorityUpdate = () => {
    if (selectedTicket && newPriority) {
      priorityMutation.mutate({ ticketId: selectedTicket._id, priority: newPriority })
    }
  }

  const handleAssign = () => {
    if (selectedTicket && assignTo) {
      assignMutation.mutate({ ticketId: selectedTicket._id, assignTo })
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  const stats = statsData?.data || {
    total: 0,
    open: 0,
    inProgress: 0,
    resolved: 0,
    closed: 0,
    urgent: 0,
    high: 0,
    medium: 0,
    low: 0
  }

  return (
    <Box sx={{ p: 3 }}>
      <Typography variant="h4" gutterBottom>
        Support Tickets Management
      </Typography>

      {/* Stats Cards */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Total Tickets
              </Typography>
              <Typography variant="h4">
                {statsLoading ? <CircularProgress size={20} /> : stats.total}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Open Tickets
              </Typography>
              <Typography variant="h4" color="error.main">
                {statsLoading ? <CircularProgress size={20} /> : stats.open}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                In Progress
              </Typography>
              <Typography variant="h4" color="warning.main">
                {statsLoading ? <CircularProgress size={20} /> : stats.inProgress}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <Card>
            <CardContent>
              <Typography color="textSecondary" gutterBottom>
                Urgent Priority
              </Typography>
              <Typography variant="h4" color="error.main">
                {statsLoading ? <CircularProgress size={20} /> : stats.urgent}
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Filters */}
      <Paper sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={6} md={3}>
            <TextField
              fullWidth
              placeholder="Search by user email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <FormControl fullWidth>
              <InputLabel>Status</InputLabel>
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                label="Status"
              >
                <MenuItem value="">All</MenuItem>
                <MenuItem value="open">Open</MenuItem>
                <MenuItem value="in_progress">In Progress</MenuItem>
                <MenuItem value="waiting_for_user">Waiting for User</MenuItem>
                <MenuItem value="resolved">Resolved</MenuItem>
                <MenuItem value="closed">Closed</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <FormControl fullWidth>
              <InputLabel>Priority</InputLabel>
              <Select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                label="Priority"
              >
                <MenuItem value="">All</MenuItem>
                <MenuItem value="urgent">Urgent</MenuItem>
                <MenuItem value="high">High</MenuItem>
                <MenuItem value="medium">Medium</MenuItem>
                <MenuItem value="low">Low</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <TextField
              fullWidth
              placeholder="Category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={2}>
            <TextField
              fullWidth
              placeholder="Assigned to"
              value={assignedFilter}
              onChange={(e) => setAssignedFilter(e.target.value)}
            />
          </Grid>
          <Grid item xs={12} sm={6} md={1}>
            <IconButton onClick={() => refetchTickets()}>
              <RefreshIcon />
            </IconButton>
          </Grid>
        </Grid>
      </Paper>

      {/* Tickets Table */}
      <TableContainer component={Paper}>
        <Table>
          <TableHead>
            <TableRow>
              <TableCell>Ticket ID</TableCell>
              <TableCell>Title</TableCell>
              <TableCell>User</TableCell>
              <TableCell>Status</TableCell>
              <TableCell>Priority</TableCell>
              <TableCell>Category</TableCell>
              <TableCell>Assigned To</TableCell>
              <TableCell>Created</TableCell>
              <TableCell>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {ticketsLoading ? (
              <TableRow>
                <TableCell colSpan={9} align="center">
                  <CircularProgress />
                </TableCell>
              </TableRow>
            ) : ticketsData?.data?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} align="center">
                  No tickets found
                </TableCell>
              </TableRow>
            ) : (
              ticketsData?.data?.map((ticket: SupportTicket) => (
                <TableRow key={ticket._id} hover>
                  <TableCell>{ticket._id.slice(-8)}</TableCell>
                  <TableCell>{ticket.title}</TableCell>
                  <TableCell>{ticket.userName} ({ticket.userEmail})</TableCell>
                  <TableCell>
                    <Chip
                      label={ticket.status.replace('_', ' ')}
                      color={getStatusColor(ticket.status) as any}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>
                    <Chip
                      label={ticket.priority}
                      color={getPriorityColor(ticket.priority) as any}
                      size="small"
                    />
                  </TableCell>
                  <TableCell>{ticket.category}</TableCell>
                  <TableCell>{ticket.assignedToName || 'Unassigned'}</TableCell>
                  <TableCell>{formatDate(ticket.createdAt)}</TableCell>
                  <TableCell>
                    <Tooltip title="View Details">
                      <IconButton
                        size="small"
                        onClick={() => setSelectedTicket(ticket)}
                      >
                        <MessageIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Reply">
                      <IconButton
                        size="small"
                        onClick={() => {
                          setSelectedTicket(ticket)
                          setReplyDialogOpen(true)
                        }}
                      >
                        <ReplyIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Change Status">
                      <IconButton
                        size="small"
                        onClick={() => {
                          setSelectedTicket(ticket)
                          setNewStatus(ticket.status)
                          setStatusDialogOpen(true)
                        }}
                      >
                        <CheckCircleIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Change Priority">
                      <IconButton
                        size="small"
                        onClick={() => {
                          setSelectedTicket(ticket)
                          setNewPriority(ticket.priority)
                          setPriorityDialogOpen(true)
                        }}
                      >
                        <PriorityHighIcon />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Assign">
                      <IconButton
                        size="small"
                        onClick={() => {
                          setSelectedTicket(ticket)
                          setAssignDialogOpen(true)
                        }}
                      >
                        <AssignmentIcon />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Pagination */}
      {ticketsData?.pagination && ticketsData.pagination.totalPages > 1 && (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
          <Pagination
            count={ticketsData.pagination.totalPages}
            page={page}
            onChange={(e, value) => setPage(value)}
            color="primary"
          />
        </Box>
      )}

      {/* Ticket Detail Dialog */}
      <Dialog
        open={!!selectedTicket && !replyDialogOpen && !assignDialogOpen && !statusDialogOpen && !priorityDialogOpen}
        onClose={() => setSelectedTicket(null)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle>
          Ticket Details - {selectedTicket?.title}
        </DialogTitle>
        <DialogContent>
          {selectedTicket && (
            <Box>
              <Typography variant="h6" gutterBottom>
                Description
              </Typography>
              <Typography paragraph>{selectedTicket.description}</Typography>

              <Divider sx={{ my: 2 }} />

              <Grid container spacing={2} sx={{ mb: 2 }}>
                <Grid item xs={6} sm={3}>
                  <Typography variant="subtitle2">Status</Typography>
                  <Chip
                    label={selectedTicket.status.replace('_', ' ')}
                    color={getStatusColor(selectedTicket.status) as any}
                  />
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Typography variant="subtitle2">Priority</Typography>
                  <Chip
                    label={selectedTicket.priority}
                    color={getPriorityColor(selectedTicket.priority) as any}
                  />
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Typography variant="subtitle2">Category</Typography>
                  <Typography>{selectedTicket.category}</Typography>
                </Grid>
                <Grid item xs={6} sm={3}>
                  <Typography variant="subtitle2">Assigned To</Typography>
                  <Typography>{selectedTicket.assignedToName || 'Unassigned'}</Typography>
                </Grid>
              </Grid>

              {selectedTicket.tags.length > 0 && (
                <Box sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" gutterBottom>
                    Tags
                  </Typography>
                  <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                    {selectedTicket.tags.map((tag, index) => (
                      <Chip key={index} label={tag} size="small" variant="outlined" />
                    ))}
                  </Box>
                </Box>
              )}

              <Divider sx={{ my: 2 }} />

              <Typography variant="h6" gutterBottom>
                Conversation
              </Typography>
              <List>
                <ListItem>
                  <ListItemAvatar>
                    <Avatar>
                      <PersonIcon />
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={selectedTicket.userName}
                    secondary={
                      <>
                        <Typography variant="body2" color="text.secondary">
                          {formatDate(selectedTicket.createdAt)}
                        </Typography>
                        {selectedTicket.description}
                      </>
                    }
                  />
                </ListItem>
                {selectedTicket.replies.map((reply) => (
                  <ListItem key={reply._id}>
                    <ListItemAvatar>
                      <Avatar>
                        <PersonIcon />
                      </Avatar>
                    </ListItemAvatar>
                    <ListItemText
                      primary={reply.authorName}
                      secondary={
                        <>
                          <Typography variant="body2" color="text.secondary">
                            {formatDate(reply.createdAt)}
                          </Typography>
                          {reply.message}
                        </>
                      }
                    />
                  </ListItem>
                ))}
              </List>
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSelectedTicket(null)}>Close</Button>
          <Button
            variant="contained"
            onClick={() => setReplyDialogOpen(true)}
          >
            Reply
          </Button>
        </DialogActions>
      </Dialog>

      {/* Reply Dialog */}
      <Dialog open={replyDialogOpen} onClose={() => setReplyDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Reply to Ticket</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Reply Message"
            fullWidth
            multiline
            rows={4}
            value={replyMessage}
            onChange={(e) => setReplyMessage(e.target.value)}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setReplyDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleReply}
            variant="contained"
            disabled={!replyMessage.trim() || replyMutation.isPending}
          >
            {replyMutation.isPending ? <CircularProgress size={20} /> : 'Send Reply'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Status Update Dialog */}
      <Dialog open={statusDialogOpen} onClose={() => setStatusDialogOpen(false)}>
        <DialogTitle>Update Ticket Status</DialogTitle>
        <DialogContent>
          <FormControl fullWidth sx={{ mt: 1 }}>
            <InputLabel>Status</InputLabel>
            <Select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              label="Status"
            >
              <MenuItem value="open">Open</MenuItem>
              <MenuItem value="in_progress">In Progress</MenuItem>
              <MenuItem value="waiting_for_user">Waiting for User</MenuItem>
              <MenuItem value="resolved">Resolved</MenuItem>
              <MenuItem value="closed">Closed</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setStatusDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleStatusUpdate}
            variant="contained"
            disabled={statusMutation.isPending}
          >
            {statusMutation.isPending ? <CircularProgress size={20} /> : 'Update Status'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Priority Update Dialog */}
      <Dialog open={priorityDialogOpen} onClose={() => setPriorityDialogOpen(false)}>
        <DialogTitle>Update Ticket Priority</DialogTitle>
        <DialogContent>
          <FormControl fullWidth sx={{ mt: 1 }}>
            <InputLabel>Priority</InputLabel>
            <Select
              value={newPriority}
              onChange={(e) => setNewPriority(e.target.value)}
              label="Priority"
            >
              <MenuItem value="low">Low</MenuItem>
              <MenuItem value="medium">Medium</MenuItem>
              <MenuItem value="high">High</MenuItem>
              <MenuItem value="urgent">Urgent</MenuItem>
            </Select>
          </FormControl>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setPriorityDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handlePriorityUpdate}
            variant="contained"
            disabled={priorityMutation.isPending}
          >
            {priorityMutation.isPending ? <CircularProgress size={20} /> : 'Update Priority'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Assign Dialog */}
      <Dialog open={assignDialogOpen} onClose={() => setAssignDialogOpen(false)}>
        <DialogTitle>Assign Ticket</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            label="Assign to (Admin ID)"
            fullWidth
            value={assignTo}
            onChange={(e) => setAssignTo(e.target.value)}
            helperText="Enter the admin user ID to assign this ticket to"
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAssignDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleAssign}
            variant="contained"
            disabled={!assignTo.trim() || assignMutation.isPending}
          >
            {assignMutation.isPending ? <CircularProgress size={20} /> : 'Assign'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar for notifications */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={6000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
      >
        <Alert
          onClose={() => setSnackbar({ ...snackbar, open: false })}
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Box>
  )
}

export default SupportTicketsPage