'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import axios from 'axios'

// ✅ FIX #5 — Set baseURL once at module level, not inside component render
const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api/v1'
axios.defaults.baseURL = API_BASE
axios.defaults.withCredentials = false

// Add auth token interceptor once at module level
axios.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('admin_token')
    if (token) config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

interface User {
  id: string
  email: string
  role: 'admin' | 'super_admin'
  username: string
}

interface AuthContextType {
  user: User | null
  login: (email: string, password: string) => Promise<void>
  verify2FA: (userId: string, token: string) => Promise<void>
  logout: () => void
  isLoading: boolean
  isAuthenticated: boolean
  requires2FA: boolean
  userIdFor2FA: string | null
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

interface AuthProviderProps {
  children: ReactNode
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [requires2FA, setRequires2FA] = useState(false)
  const [userIdFor2FA, setUserIdFor2FA] = useState<string | null>(null)
  const router = useRouter()

  // Handle 401 responses — redirect to login
  useEffect(() => {
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('admin_token')
          localStorage.removeItem('admin_user')
          setUser(null)
          router.push('/login')
        }
        return Promise.reject(error)
      }
    )
    return () => axios.interceptors.response.eject(interceptor)
  }, [router])

  useEffect(() => {
    const token = localStorage.getItem('admin_token')
    const savedUser = localStorage.getItem('admin_user')

    if (token && savedUser) {
      try {
        setUser(JSON.parse(savedUser))
      } catch (error) {
        console.error('Error parsing saved user:', error)
        localStorage.removeItem('admin_token')
        localStorage.removeItem('admin_user')
      }
    }
    setIsLoading(false)
  }, [])

  const login = async (email: string, password: string) => {
    try {
      const response = await axios.post('/auth/login', { email, password })

      const { requires2FA: needs2FA, userId, token, user: userData } = response.data.data

      if (needs2FA) {
        setRequires2FA(true)
        setUserIdFor2FA(userId)
        return
      }

      // Verify user has admin role
      if (!userData.role || (userData.role !== 'admin' && userData.role !== 'super_admin')) {
        throw new Error('Access denied. Admin privileges required.')
      }

      localStorage.setItem('admin_token', token)
      localStorage.setItem('admin_user', JSON.stringify(userData))
      setUser(userData)

      router.push('/dashboard')
    } catch (error: any) {
      console.error('Login error:', error)
      throw new Error(error.response?.data?.message || 'Login failed')
    }
  }

  const verify2FA = async (userId: string, token: string) => {
    try {
      const response = await axios.post('/auth/login/2fa', { userId, token })

      const { token: jwtToken, user: userData } = response.data.data

      // Verify user has admin role
      if (!userData.role || (userData.role !== 'admin' && userData.role !== 'super_admin')) {
        throw new Error('Access denied. Admin privileges required.')
      }

      localStorage.setItem('admin_token', jwtToken)
      localStorage.setItem('admin_user', JSON.stringify(userData))
      setUser(userData)
      setRequires2FA(false)
      setUserIdFor2FA(null)

      router.push('/dashboard')
    } catch (error: any) {
      console.error('2FA verification error:', error)
      throw new Error(error.response?.data?.message || '2FA verification failed')
    }
  }

  const logout = () => {
    localStorage.removeItem('admin_token')
    localStorage.removeItem('admin_user')
    setUser(null)
    setRequires2FA(false)
    setUserIdFor2FA(null)
    router.push('/login')
  }

  const value: AuthContextType = {
    user,
    login,
    verify2FA,
    logout,
    isLoading,
    isAuthenticated: !!user,
    requires2FA,
    userIdFor2FA,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}