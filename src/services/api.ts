import axios from 'axios'

// API Response types
export interface ApiResponse<T = any> {
  success: boolean
  data: T
  message?: string
  error?: string
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

// User types
export interface User {
  _id: string
  username: string
  email: string
  role: 'user' | 'admin' | 'super_admin'
  balance: number
  totalInvested: number
  totalWithdrawn: number
  isActive: boolean
  isFrozen: boolean
  createdAt: string
  lastLogin?: string
  referralCode?: string
  referredBy?: string
}

export interface UserStats {
  totalUsers: number
  activeUsers: number
  frozenUsers: number
  bannedUsers?: number
}

export interface SystemStats {
  totalRevenue: number
  totalUsers: number
  activeInvestments: number
  pendingWithdrawals: number
  systemHealth?: { mongodb?: boolean; redis?: boolean; paystack?: boolean }
  recentActivity?: { deposits?: number; withdrawals?: number; investments?: number }
}

export interface Plan {
  _id: string
  name: string
  description?: string
  min_amount: number
  minAmount?: number
  max_amount?: number
  maxAmount?: number
  daily_profit_percentage: number
  interestRate?: number
  duration_days: number
  duration?: number
  is_active: boolean
  isActive?: boolean
}

export interface Transaction {
  _id: string
  user_id: string
  type: string
  amount: number
  status: string
  reference?: string
  description?: string
  meta?: any
  created_at: string
  createdAt?: string
  userId?: string
}

// Withdrawal types
export interface WithdrawalRequest {
  _id: string
  userId: string
  amount: number
  status: 'pending' | 'approved' | 'rejected'
  reference?: string
  bankDetails?: {
    accountName: string
    accountNumber: string
    bankName: string
  }
  createdAt: string
  userEmail?: string
  userName?: string
  rejectionReason?: string
}

class ApiService {
  private baseURL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1'

  constructor() {
    axios.interceptors.request.use((config) => {
      const token = localStorage.getItem('admin_token') || localStorage.getItem('token')
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
      return config
    })
  }

  // ── Users ──────────────────────────────────────────────────────────────────

  async getUsers(page = 1, limit = 20, search?: string) {
    const params = new URLSearchParams({ page: page.toString(), limit: limit.toString() })
    if (search) params.append('search', search)
    const response = await axios.get<ApiResponse<User[]>>(`${this.baseURL}/admin/users?${params}`)
    return response.data
  }

  async getUserStats() {
    const response = await axios.get<ApiResponse<UserStats>>(`${this.baseURL}/admin/stats`)
    return response.data
  }

  async freezeUser(userId: string, reason: string) {
    const response = await axios.patch<ApiResponse<User>>(`${this.baseURL}/admin/users/${userId}/freeze`, { reason })
    return response.data
  }

  async unfreezeUser(userId: string) {
    const response = await axios.patch<ApiResponse<User>>(`${this.baseURL}/admin/users/${userId}/unfreeze`)
    return response.data
  }

  async adjustBalance(userId: string, amount: number, reason: string, type: 'credit' | 'debit') {
    const response = await axios.patch<ApiResponse<any>>(`${this.baseURL}/admin/users/${userId}/balance`, { amount, reason, type })
    return response.data
  }

  // ── Payments / Deposits ────────────────────────────────────────────────────

  async getAdminPayments(page = 1, limit = 20, filters?: {
    status?: string
    userId?: string
    dateFrom?: string
    dateTo?: string
  }) {
    const params = new URLSearchParams({ page: page.toString(), limit: limit.toString() })
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => { if (value) params.append(key, value) })
    }
    const response = await axios.get<any>(`${this.baseURL}/admin/payments?${params}`)
    return response.data
  }

  async approvePayment(paymentId: string) {
    const response = await axios.post<ApiResponse<any>>(`${this.baseURL}/admin/payments/${paymentId}/approve`)
    return response.data
  }

  async rejectPayment(paymentId: string, reason: string) {
    const response = await axios.post<ApiResponse<any>>(`${this.baseURL}/admin/payments/${paymentId}/reject`, { reason })
    return response.data
  }

  // ── Withdrawals ────────────────────────────────────────────────────────────

  async getWithdrawals(page = 1, limit = 20, filters?: {
    status?: string
    userId?: string
    dateFrom?: string
    dateTo?: string
  }) {
    const params = new URLSearchParams({ page: page.toString(), limit: limit.toString() })
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => { if (value) params.append(key, value) })
    }
    const response = await axios.get<PaginatedResponse<WithdrawalRequest>>(`${this.baseURL}/admin/withdrawals?${params}`)
    return response.data
  }

  async getPendingWithdrawals() {
    const response = await axios.get<ApiResponse<WithdrawalRequest[]>>(`${this.baseURL}/admin/withdrawals/pending`)
    return response.data
  }

  async approveWithdrawal(id: string) {
    const response = await axios.post<ApiResponse<WithdrawalRequest>>(`${this.baseURL}/admin/withdrawals/${id}/approve`)
    return response.data
  }

  async rejectWithdrawal(id: string, reason: string) {
    const response = await axios.post<ApiResponse<WithdrawalRequest>>(`${this.baseURL}/admin/withdrawals/${id}/reject`, { reason })
    return response.data
  }

  // ── Transactions ───────────────────────────────────────────────────────────

  async getTransactions(page = 1, limit = 50, filters?: { type?: string; status?: string; userId?: string; dateFrom?: string; dateTo?: string }) {
    const params = new URLSearchParams({ page: page.toString(), limit: limit.toString() })
    if (filters) Object.entries(filters).forEach(([k, v]) => { if (v) params.append(k, v) })
    const response = await axios.get<any>(`${this.baseURL}/admin/transactions?${params}`)
    return response.data
  }

  // ── Support Tickets ────────────────────────────────────────────────────────

  async getAllSupportTickets(page = 1, limit = 20, filters?: {
    status?: string
    priority?: string
    category?: string
    userId?: string
    assignedTo?: string
    dateFrom?: string
    dateTo?: string
  }) {
    const params = new URLSearchParams({ page: page.toString(), limit: limit.toString() })
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => { if (value) params.append(key, value) })
    }
    const response = await axios.get<PaginatedResponse<any>>(`${this.baseURL}/support?${params}`)
    return response.data
  }

  async getSupportTicket(id: string) {
    const response = await axios.get<ApiResponse<any>>(`${this.baseURL}/support/${id}`)
    return response.data
  }

  async addTicketReply(ticketId: string, reply: string) {
    const response = await axios.post<ApiResponse<any>>(`${this.baseURL}/support/${ticketId}/reply`, { reply })
    return response.data
  }

  async updateTicketStatus(ticketId: string, status: string) {
    const response = await axios.patch<ApiResponse<any>>(`${this.baseURL}/support/${ticketId}/status`, { status })
    return response.data
  }

  async updateTicketPriority(ticketId: string, priority: string) {
    const response = await axios.patch<ApiResponse<any>>(`${this.baseURL}/support/${ticketId}/priority`, { priority })
    return response.data
  }

  async assignTicket(ticketId: string, assignTo: string) {
    const response = await axios.post<ApiResponse<any>>(`${this.baseURL}/support/${ticketId}/assign`, { assignTo })
    return response.data
  }

  async addTicketTags(ticketId: string, tags: string[]) {
    const response = await axios.post<ApiResponse<any>>(`${this.baseURL}/support/${ticketId}/tags`, { tags })
    return response.data
  }

  async getSupportTicketStats() {
    const response = await axios.get<ApiResponse<any>>(`${this.baseURL}/support/admin/stats`)
    return response.data
  }

  async closeTicket(ticketId: string, closureNote?: string) {
    const response = await axios.post<ApiResponse<any>>(`${this.baseURL}/support/${ticketId}/close`, { closureNote })
    return response.data
  }

  // ── IP Blacklist ───────────────────────────────────────────────────────────

  async getIPBlacklist(page = 1, limit = 50) {
    const params = new URLSearchParams({ page: page.toString(), limit: limit.toString() })
    const response = await axios.get<ApiResponse<{ ips: any[] }>>(`${this.baseURL}/admin/ip-blacklist?${params}`)
    return response.data
  }

  async getIPBlacklistStats() {
    const response = await axios.get<ApiResponse<{ stats: any }>>(`${this.baseURL}/admin/ip-blacklist/stats`)
    return response.data
  }

  async addIPToBlacklist(ipData: { ip_address: string; reason: string; duration?: number }) {
    const response = await axios.post<ApiResponse<any>>(`${this.baseURL}/admin/ip-blacklist`, ipData)
    return response.data
  }

  async removeIPFromBlacklist(ipAddress: string) {
    const response = await axios.delete<ApiResponse<any>>(`${this.baseURL}/admin/ip-blacklist/${ipAddress}`)
    return response.data
  }

  // ── System Stats ───────────────────────────────────────────────────────────

  async getSystemStats() {
    const response = await axios.get<ApiResponse<SystemStats>>(`${this.baseURL}/admin/stats`)
    return response.data
  }

  async getStatsOverview() {
    const response = await axios.get<ApiResponse<SystemStats>>(`${this.baseURL}/admin/stats/overview`)
    return response.data
  }

  async getSupportedBanks() {
    const response = await axios.get<ApiResponse<any[]>>(`${this.baseURL}/payments/banks`)
    return response.data
  }

  // ── Analytics ──────────────────────────────────────────────────────────────

  async getRevenueAnalytics(period = 'monthly', months = 12) {
    const response = await axios.get<ApiResponse<any[]>>(`${this.baseURL}/admin/analytics/revenue?period=${period}&months=${months}`)
    return response.data
  }

  async getUserGrowthAnalytics(period = 'monthly', months = 12) {
    const response = await axios.get<ApiResponse<any[]>>(`${this.baseURL}/admin/analytics/users?period=${period}&months=${months}`)
    return response.data
  }

  async getPaymentMethodAnalytics() {
    const response = await axios.get<ApiResponse<any[]>>(`${this.baseURL}/admin/analytics/payments`)
    return response.data
  }

  async getGeographicAnalytics() {
    const response = await axios.get<ApiResponse<any[]>>(`${this.baseURL}/admin/analytics/geographic`)
    return response.data
  }

  async getROIAnalytics() {
    const response = await axios.get<ApiResponse<any>>(`${this.baseURL}/admin/analytics/roi`)
    return response.data
  }

  async getTopPerformingPlans() {
    const response = await axios.get<ApiResponse<any[]>>(`${this.baseURL}/admin/analytics/plans`)
    return response.data
  }

  async exportAnalyticsData(type: string, format = 'csv') {
    const response = await axios.get(`${this.baseURL}/admin/analytics/export/${type}?format=${format}`)
    return response.data
  }

  async getRiskMetrics() {
    const response = await axios.get<ApiResponse<any>>(`${this.baseURL}/risk/admin/risk-metrics`)
    return response.data
  }

  async getFraudAlerts() {
    const response = await axios.get<ApiResponse<any[]>>(`${this.baseURL}/risk/admin/fraud-alerts`)
    return response.data
  }

  // ── Preset Amounts ─────────────────────────────────────────────────────────

  async getPresetAmounts(type?: 'deposit' | 'withdrawal') {
    const url = type ? `${this.baseURL}/admin/preset-amounts/${type}` : `${this.baseURL}/admin/preset-amounts`
    const response = await axios.get<ApiResponse<any[]>>(url)
    return response.data
  }

  async createPresetAmount(data: { type: 'deposit' | 'withdrawal'; amount: number; label?: string; is_active?: boolean; sort_order?: number }) {
    const response = await axios.post<ApiResponse<any>>(`${this.baseURL}/admin/preset-amounts`, data)
    return response.data
  }

  async updatePresetAmount(id: string, data: { amount?: number; label?: string; is_active?: boolean; sort_order?: number }) {
    const response = await axios.put<ApiResponse<any>>(`${this.baseURL}/admin/preset-amounts/${id}`, data)
    return response.data
  }

  async togglePresetAmount(id: string) {
    const response = await axios.patch<ApiResponse<any>>(`${this.baseURL}/admin/preset-amounts/${id}/toggle`)
    return response.data
  }

  async deletePresetAmount(id: string) {
    const response = await axios.delete<ApiResponse<any>>(`${this.baseURL}/admin/preset-amounts/${id}`)
    return response.data
  }

  async getSuspiciousActivities() {
    const response = await axios.get<ApiResponse<any[]>>(`${this.baseURL}/risk/suspicious`)
    return response.data
  }

  async isolateUser(userId: string, reason: string) {
    const response = await axios.post<ApiResponse<any>>(`${this.baseURL}/risk/admin/users/${userId}/isolate`, { reason })
    return response.data
  }

  async releaseUser(userId: string) {
    const response = await axios.post<ApiResponse<any>>(`${this.baseURL}/risk/admin/users/${userId}/release`)
    return response.data
  }

  async getPlans() {
    const response = await axios.get<ApiResponse<any[]>>(`${this.baseURL}/plans`)
    return response.data
  }

  async createPlan(data: any) {
    const response = await axios.post<ApiResponse<any>>(`${this.baseURL}/admin/investment-plans`, data)
    return response.data
  }

  async updatePlan(id: string, data: any) {
    const response = await axios.put<ApiResponse<any>>(`${this.baseURL}/admin/investment-plans/${id}`, data)
    return response.data
  }

  async deletePlan(id: string) {
    const response = await axios.delete<ApiResponse<any>>(`${this.baseURL}/admin/investment-plans/${id}`)
    return response.data
  }

  // ── Audit Logs ─────────────────────────────────────────────────────────────

  async getAuditLogs(pageOrFilters: number | { action?: string; user?: string; dateFrom?: string; dateTo?: string } = 1, limit = 50, filters?: { action?: string; user?: string; dateFrom?: string; dateTo?: string }) {
    let page = 1
    let f = filters
    if (typeof pageOrFilters === 'object') { f = pageOrFilters } else { page = pageOrFilters }
    const params = new URLSearchParams({ page: page.toString(), limit: limit.toString() })
    if (f) Object.entries(f).forEach(([k, v]) => { if (v) params.append(k, v) })
    const response = await axios.get<any>(`${this.baseURL}/admin/logs/admin?${params}`)
    return response.data
  }

  // ── Risk / Fraud ───────────────────────────────────────────────────────────

  async blockUser(userId: string) {
    const response = await axios.post<ApiResponse<any>>(`${this.baseURL}/admin/security/users/${userId}/block`)
    return response.data
  }

  async unblockUser(userId: string) {
    const response = await axios.post<ApiResponse<any>>(`${this.baseURL}/admin/security/users/${userId}/unblock`)
    return response.data
  }

  // ── Plans ──────────────────────────────────────────────────────────────────

}

export const apiService = new ApiService()
