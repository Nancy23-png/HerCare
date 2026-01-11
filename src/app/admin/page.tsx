"use client"

import { useState, useEffect } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/contexts/auth-context"
import { Shield, Users, AlertTriangle, BarChart3 } from "lucide-react"
import { useRouter } from "next/navigation"

function AdminDashboardPage() {
  const { user } = useAuth()
  const router = useRouter()
  const [stats, setStats] = useState<any>(null)
  const [moderationQueue, setModerationQueue] = useState<any[]>([])

  useEffect(() => {
    if (user?.role !== "admin" && user?.role !== "moderator") {
      router.push("/dashboard")
      return
    }

    fetchData()
  }, [user, router])

  const fetchData = async () => {
    try {
      const accessToken = localStorage.getItem("accessToken")

      const [moderationRes] = await Promise.all([
        fetch("/api/admin/moderation?status=pending", {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
      ])

      if (moderationRes.ok) {
        const data = await moderationRes.json()
        setModerationQueue(data.items || [])
      }
    } catch (error) {
      console.error("Error fetching admin data:", error)
    }
  }

  if (user?.role !== "admin" && user?.role !== "moderator") {
    return null
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-lavender-50 to-peach-50">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">Admin Dashboard</h1>
          <p className="text-muted-foreground text-lg">
            Manage users, content, and platform analytics
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Users className="h-5 w-5 text-rose-600" />
                <CardTitle>Users</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <Button variant="outline" className="w-full" asChild>
                <a href="/admin/users">Manage Users</a>
              </Button>
            </CardContent>
          </Card>

          <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-peach-600" />
                <CardTitle>Moderation</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <p className="text-2xl font-bold">{moderationQueue.length}</p>
                <p className="text-sm text-muted-foreground">Pending reviews</p>
                <Button variant="outline" className="w-full" asChild>
                  <a href="/admin/moderation">Review Queue</a>
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <div className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-lavender-600" />
                <CardTitle>Analytics</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <Button variant="outline" className="w-full" asChild>
                <a href="/admin/analytics">View Analytics</a>
              </Button>
            </CardContent>
          </Card>

          <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-rose-600" />
                <CardTitle>Settings</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <Button variant="outline" className="w-full">Platform Settings</Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

export default function AdminPage() {
  return (
    <ProtectedRoute>
      <AdminDashboardPage />
    </ProtectedRoute>
  )
}
