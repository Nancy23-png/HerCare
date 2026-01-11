"use client"

import { createContext, useContext, useEffect, useState, ReactNode } from "react"
import { useRouter } from "next/navigation"

interface User {
  id: string
  email: string
  role: string
  name?: string
  lifeStage?: string
}

interface AuthContextType {
  user: User | null
  isLoading: boolean
  login: (accessToken: string, refreshToken: string, userData?: User) => Promise<void>
  logout: () => void
  refreshAuth: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [hasInitialized, setHasInitialized] = useState(false)
  const router = useRouter()

  const fetchUser = async () => {
    const accessToken = localStorage.getItem("accessToken")
    if (!accessToken) {
      setIsLoading(false)
      return
    }

    try {
      const response = await fetch("/api/auth/me", {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        setUser(data.user)
        setIsLoading(false)
      } else if (response.status === 401) {
        // Token might be expired, try to refresh
        try {
          await refreshAuth()
        } catch (refreshError) {
          // Refresh failed, clear tokens only if we don't have a user
          if (!user) {
            console.error("Auth refresh failed:", refreshError)
            localStorage.removeItem("accessToken")
            localStorage.removeItem("refreshToken")
            setUser(null)
          }
          setIsLoading(false)
        }
      } else {
        // Other error, but don't clear tokens if we have a user
        console.error("Auth error:", response.status, response.statusText)
        if (!user) {
          setIsLoading(false)
        }
      }
    } catch (error) {
      console.error("Auth fetch error:", error)
      // Only clear tokens if we don't have a user (might be a network error)
      if (!user) {
        localStorage.removeItem("accessToken")
        localStorage.removeItem("refreshToken")
        setIsLoading(false)
      }
    }
  }

  const refreshAuth = async () => {
    const refreshToken = localStorage.getItem("refreshToken")
    if (!refreshToken) {
      setUser(null)
      setIsLoading(false)
      return
    }

    try {
      const response = await fetch("/api/auth/refresh", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${refreshToken}`,
        },
      })

      if (response.ok) {
        const data = await response.json()
        localStorage.setItem("accessToken", data.accessToken)
        localStorage.setItem("refreshToken", data.refreshToken)
        await fetchUser()
      } else {
        throw new Error("Refresh failed")
      }
    } catch (error) {
      localStorage.removeItem("accessToken")
      localStorage.removeItem("refreshToken")
      setUser(null)
      setIsLoading(false)
    }
  }

  useEffect(() => {
    // Only initialize once on mount
    if (hasInitialized) return
    
    const initAuth = async () => {
      const hasToken = typeof window !== "undefined" ? localStorage.getItem("accessToken") : null
      
      if (hasToken) {
        // We have a token, fetch user data (only if we don't already have user)
        if (!user) {
          await fetchUser()
        } else {
          // We already have a user from login, just mark as done
          setIsLoading(false)
        }
      } else {
        // No token, we're done loading
        setIsLoading(false)
      }
      
      setHasInitialized(true)
    }
    
    initAuth()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []) // Only run once on mount

  const login = async (accessToken: string, refreshToken: string, userData?: User) => {
    localStorage.setItem("accessToken", accessToken)
    localStorage.setItem("refreshToken", refreshToken)
    
    // If user data is provided, use it directly (faster)
    if (userData) {
      setUser(userData)
      setIsLoading(false)
      setHasInitialized(true) // Mark as initialized so useEffect doesn't fetch again
    } else {
      // Otherwise fetch from API
      await fetchUser()
      setHasInitialized(true)
    }
  }

  const logout = () => {
    localStorage.removeItem("accessToken")
    localStorage.removeItem("refreshToken")
    setUser(null)
    router.push("/login")
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, refreshAuth }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}
