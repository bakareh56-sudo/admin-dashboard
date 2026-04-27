# Admin Dashboard - Modern Next.js Frontend

A production-ready admin dashboard built with Next.js 16, TypeScript, Material-UI, and React Query for managing the investment platform backend APIs.

## 🚀 Features

### Authentication & Security
- JWT token-based authentication
- Automatic token refresh and 401 handling
- Role-based access control (Admin & Super Admin)
- Protected routes with AuthProvider
- Secure token storage in localStorage
- Auto-logout on authentication failure

### User Management
- View all users with pagination
- Search and filter users
- Freeze/unfreeze user accounts
- Adjust user balances (credit/debit)
- User statistics dashboard
- Real-time user status updates

### Transaction Management
- View all transactions with advanced filtering
- Filter by transaction type, status, and date range
- Export transaction data
- Real-time transaction updates
- Detailed transaction information

### Withdrawal Processing
- View pending withdrawal requests
- Approve or reject withdrawals
- Bank account verification
- Withdrawal summary dashboard
- Real-time processing status
- Rejection reason tracking

### Investment Plans
- Create, read, update, delete investment plans
- Plan configuration management
- Min/max investment amounts
- Interest rate settings
- Plan activation/deactivation
- Super admin only access

### Risk Management Dashboard
- Real-time fraud detection metrics
- High-risk user identification
- User isolation and release controls
- Fraud score tracking
- Risk trend visualization
- Weekly risk analytics

### Audit Logs
- Complete audit trail of all admin actions
- Advanced filtering and search
- Date range filtering
- Action type filtering
- Success/failure tracking
- Detailed action information

### Settings
- Platform configuration
- Security settings
- Fraud detection thresholds
- Withdrawal limits
- Notification preferences
- Rate limiting configuration
- Super admin only access

## 📁 Project Structure

```
admin-dashboard/
├── src/
│   ├── app/
│   │   ├── layout.tsx                 # Root layout with providers
│   │   ├── page.tsx                   # Home/redirect page
│   │   ├── login/
│   │   │   └── page.tsx               # Login page
│   │   └── dashboard/
│   │       ├── page.tsx               # Dashboard overview
│   │       ├── users/
│   │       │   └── page.tsx           # User management
│   │       ├── transactions/
│   │       │   └── page.tsx           # Transactions view
│   │       ├── withdrawals/
│   │       │   └── page.tsx           # Withdrawal processing
│   │       ├── plans/
│   │       │   └── page.tsx           # Plan management
│   │       ├── risk/
│   │       │   └── page.tsx           # Risk dashboard
│   │       ├── audit/
│   │       │   └── page.tsx           # Audit logs
│   │       └── settings/
│   │           └── page.tsx           # Settings
│   ├── components/
│   │   ├── DashboardLayout.tsx        # Main layout wrapper
│   │   └── ProtectedRoute.tsx         # Route protection
│   ├── contexts/
│   │   └── AuthContext.tsx            # Authentication context
│   ├── services/
│   │   └── api.ts                     # Backend API integration
│   └── styles/
│       └── globals.css                # Global styles
├── public/                            # Static assets
├── package.json                       # Dependencies
├── tsconfig.json                      # TypeScript config
├── next.config.ts                     # Next.js config
├── .env.local                         # Environment variables
└── README.md                          # This file
```

## 🛠 Tech Stack

- **Frontend Framework**: Next.js 16 with App Router
- **Language**: TypeScript 5
- **UI Library**: Material-UI (MUI) v5
- **State Management**: React Query (@tanstack/react-query) v5
- **HTTP Client**: Axios
- **Charts**: Chart.js with react-chartjs-2
- **Icons**: Lucide React + Material-UI Icons
- **Styling**: Tailwind CSS + Emotion (MUI styled-components)
- **Auth**: JWT tokens in localStorage
- **Forms**: Native HTML forms + Material-UI components

## 📦 Dependencies

### Core
- next: 16.2.4
- react: 19.2.4
- react-dom: 19.2.4
- typescript: ^5

### UI & Styling
- @mui/material: ^5.14.0
- @mui/icons-material: ^5.14.0
- @emotion/react: ^11.11.0
- @emotion/styled: ^11.11.0
- tailwindcss: ^4
- lucide-react: ^0.312.0

### Data & API
- axios: ^1.6.0
- @tanstack/react-query: ^5.28.0
- @tanstack/react-query-devtools: ^5.28.0
- chart.js: ^4.4.0
- react-chartjs-2: ^5.2.0

## 🚀 Getting Started

### Installation

```bash
# Navigate to project directory
cd admin-dashboard

# Install dependencies with legacy peer deps
npm install --legacy-peer-deps

# Or
yarn install
```

### Environment Setup

Create `.env.local` file:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api/v1
NEXTAUTH_SECRET=your-secret-key-here
NEXTAUTH_URL=http://localhost:3000
```

### Development

```bash
# Start development server
npm run dev

# Server runs on http://localhost:3000
```

### Production Build

```bash
# Build for production
npm run build

# Start production server
npm start
```

### Linting

```bash
npm run lint
```

## 🔐 Authentication Flow

1. User visits `/login`
2. Enters email and password
3. Backend validates and returns JWT token
4. Token stored in localStorage
5. Axios interceptors add token to all requests
6. On 401 response, user is logged out and redirected to login
7. All routes protected with `ProtectedRoute` component

## 📊 API Integration

All backend endpoints are mapped in `src/services/api.ts`:

### User Management
- `getUsers()` - Fetch paginated users
- `getUserById()` - Get single user
- `updateUser()` - Update user info
- `freezeUser()` - Freeze account
- `unfreezeUser()` - Unfreeze account
- `adjustBalance()` - Adjust user balance

### Transactions
- `getTransactions()` - Fetch transactions with filters

### Withdrawals
- `getPendingWithdrawals()` - Get pending withdrawals
- `approveWithdrawal()` - Approve withdrawal
- `rejectWithdrawal()` - Reject withdrawal

### Plans
- `getPlans()` - Get all plans
- `createPlan()` - Create new plan
- `updatePlan()` - Update plan
- `deletePlan()` - Delete plan

### Risk Management
- `getRiskMetrics()` - Get risk dashboard metrics
- `getFraudAlerts()` - Get fraud alerts
- `isolateUser()` - Isolate high-risk user
- `releaseUser()` - Release isolated user

### Audit
- `getAuditLogs()` - Get audit trail with filters

## 🎨 UI/UX Features

- **Responsive Design**: Mobile-first approach with Tailwind CSS
- **Dark Mode Ready**: Theme configuration supports dark mode
- **Loading States**: Skeleton loaders and spinners
- **Error Handling**: User-friendly error messages
- **Real-time Updates**: React Query with auto-refresh
- **Data Export**: Export functionality for reports
- **Advanced Filtering**: Multi-field filtering and search
- **Pagination**: Efficient data pagination
- **Form Validation**: Built-in form validation

## 🔄 Data Fetching & Caching

React Query handles:
- Automatic caching of API responses
- Background refetching
- Stale time management (5 minutes default)
- Error retry logic (1 retry default)
- Devtools for debugging

```typescript
const { data, isLoading, error } = useQuery({
  queryKey: ['users', page],
  queryFn: () => apiService.getUsers(page),
  refetchInterval: 30000, // 30 seconds
})
```

## 🔒 Role-Based Access Control

```typescript
// Regular Admin - accessible to all admins
<ProtectedRoute>
  <AdminPage />
</ProtectedRoute>

// Super Admin only - restricted to super_admin role
<ProtectedRoute requireSuperAdmin>
  <SettingsPage />
</ProtectedRoute>
```

## 📱 Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## 🚨 Error Handling

- Network errors with retry logic
- Authentication failures with auto-logout
- Form validation errors
- API error responses with user messages
- 404 and 500 error pages

## 📈 Performance Optimizations

- Code splitting with Next.js dynamic imports
- Image optimization with next/image
- CSS-in-JS with Emotion (no runtime overhead)
- React Query query deduplication
- Automatic request cancellation
- Route prefetching

## 🔧 Configuration

### Customize Theme

Edit `src/app/layout.tsx`:

```typescript
const theme = createTheme({
  palette: {
    primary: { main: '#your-color' },
    // ...
  },
})
```

### Adjust API Timeout

Edit `src/services/api.ts`:

```typescript
axios.defaults.timeout = 10000 // 10 seconds
```

### Change Refetch Interval

Per component:

```typescript
refetchInterval: 60000 // 60 seconds
```

## 🐛 Debugging

Enable React Query DevTools:

```typescript
// Always enabled in development
<ReactQueryDevtools initialIsOpen={false} />
```

Open browser DevTools and find the React Query panel.

## 📝 Component Structure

All pages follow the pattern:

```typescript
export default function PageName() {
  // 1. State management
  const [state, setState] = useState()
  
  // 2. Data fetching
  const { data, isLoading } = useQuery(...)
  
  // 3. Mutations
  const mutation = useMutation(...)
  
  // 4. Render
  return (
    <ProtectedRoute>
      <DashboardLayout>
        {/* Page content */}
      </DashboardLayout>
    </ProtectedRoute>
  )
}
```

## 🤝 Contributing

- Follow TypeScript strict mode
- Use Material-UI components
- Implement error handling
- Add loading states
- Test with real API responses

## 📄 License

Proprietary - Investment Platform Admin Dashboard

## 🆘 Support

For issues or questions, contact the development team.

---

**Version**: 1.0.0  
**Last Updated**: April 20, 2026  
**Status**: Production Ready