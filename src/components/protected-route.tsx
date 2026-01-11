"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth } from "@/contexts/auth-context"
import { Skeleton } from "@/components/ui/skeleton"

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth()
  const router = useRouter()
  const [shouldRedirect, setShouldRedirect] = useState(false)

  useEffect(() => {
    // Give auth context time to initialize (especially after navigation)
    const checkAuth = () => {
      const token = typeof window !== "undefined" ? localStorage.getItem("accessToken") : null
      
      // If we're done loading and have no user and no token, redirect
      if (!isLoading && !user && !token) {
        setShouldRedirect(true)
        router.push("/login")
      }
    }

    // Wait a bit for state to settle after navigation
    const timer = setTimeout(checkAuth, 200)
    
    // Also check when loading completes
    if (!isLoading) {
      checkAuth()
    }

    return () => clearTimeout(timer)
  }, [user, isLoading, router])

  // If we should redirect, show nothing
  if (shouldRedirect) {
    return null
  }

  // Show loading while auth is initializing
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-rose-50 via-lavender-50 to-peach-50 flex items-center justify-center">
        <div className="space-y-4 w-full max-w-md p-8">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    )
  }

  // Check if we have a token (even if user not loaded yet)
  const token = typeof window !== "undefined" ? localStorage.getItem("accessToken") : null
  
  // If no user but we have a token, wait a bit more (might be fetching)
  if (!user && token) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-rose-50 via-lavender-50 to-peach-50 flex items-center justify-center">
        <div className="space-y-4 w-full max-w-md p-8">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    )
  }

  // If we have a user, show content
  if (user) {
    return <>{children}</>
  }

  // No user and no token - will redirect
  return null
}
