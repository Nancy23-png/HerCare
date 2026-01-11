"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ProtectedRoute } from "@/components/protected-route"
import { useAuth } from "@/contexts/auth-context"
import {
  Heart,
  Calendar,
  Activity,
  Users,
  TrendingUp,
  AlertCircle,
  Clock,
  Target,
  BarChart3,
  ArrowRight,
  Stethoscope,
  Shield,
} from "lucide-react"
import Link from "next/link"
import { formatDate } from "@/lib/utils"

interface DashboardStats {
  cycleDaysRemaining: number | null
  nextPeriodDate: string | null
  ovulationDate: string | null
  currentPhase: string | null
  recentCycles: number
  healthProfileComplete: boolean
  upcomingAppointments: number
  communityPosts: number
}

function DashboardContent() {
  const { user } = useAuth()
  const router = useRouter()
  const [stats, setStats] = useState<DashboardStats>({
    cycleDaysRemaining: null,
    nextPeriodDate: null,
    ovulationDate: null,
    currentPhase: null,
    recentCycles: 0,
    healthProfileComplete: false,
    upcomingAppointments: 0,
    communityPosts: 0,
  })
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const fetchDashboardData = async () => {
    try {
      const accessToken = localStorage.getItem("accessToken")
      if (!accessToken) return

      // Fetch multiple data sources in parallel
      const [cyclesRes, predictionsRes, healthProfileRes, communityRes] = await Promise.all([
        fetch("/api/cycle/log", {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
        fetch("/api/cycle/predictions", {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
        fetch("/api/health-profile", {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
        fetch("/api/community/posts", {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
      ])

      const newStats: DashboardStats = {
        cycleDaysRemaining: null,
        nextPeriodDate: null,
        ovulationDate: null,
        currentPhase: null,
        recentCycles: 0,
        healthProfileComplete: false,
        upcomingAppointments: 0,
        communityPosts: 0,
      }

      if (cyclesRes.ok) {
        const cyclesData = await cyclesRes.json()
        newStats.recentCycles = cyclesData.cycles?.length || 0
      }

      if (predictionsRes.ok) {
        const predictionsData = await predictionsRes.json()
        if (predictionsData) {
          newStats.nextPeriodDate = predictionsData.predictedPeriodStart
          newStats.ovulationDate = predictionsData.ovulationDate
          newStats.currentPhase = predictionsData.currentPhase

          // Calculate days remaining
          if (predictionsData.predictedPeriodStart) {
            const nextPeriod = new Date(predictionsData.predictedPeriodStart)
            const today = new Date()
            const diffTime = nextPeriod.getTime() - today.getTime()
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
            newStats.cycleDaysRemaining = diffDays > 0 ? diffDays : null
          }
        }
      }

      if (healthProfileRes.ok) {
        const healthData = await healthProfileRes.json()
        newStats.healthProfileComplete = !!healthData.healthProfile
      }

      if (communityRes.ok) {
        const communityData = await communityRes.json()
        newStats.communityPosts = communityData.posts?.length || 0
      }

      setStats(newStats)
    } catch (error) {
      console.error("Error fetching dashboard data:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const quickActions = [
    {
      title: "Cycle Tracking",
      description: "Log your period and track symptoms",
      icon: Calendar,
      color: "rose",
      href: "/cycle",
    },
    {
      title: "Health Profile",
      description: "View and manage your health information",
      icon: Heart,
      color: "lavender",
      href: "/health-profile",
    },
    {
      title: "Community",
      description: "Connect with others in a safe space",
      icon: Users,
      color: "peach",
      href: "/community",
    },
    {
      title: "Fitness & Nutrition",
      description: "Track workouts and get recommendations",
      icon: Activity,
      color: "emerald",
      href: "/fitness",
    },
    {
      title: "PCOS Care",
      description: "Manage PCOS symptoms and medications",
      icon: Stethoscope,
      color: "purple",
      href: "/pcos",
    },
    {
      title: "Safety & Emergency",
      description: "SOS alerts and emergency contacts",
      icon: Shield,
      color: "red",
      href: "/safety",
    },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-lavender-50 to-peach-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">
            Welcome{user?.name ? `, ${user.name}` : ""} 👋
          </h1>
          <p className="text-muted-foreground text-lg">
            Your personal health and wellness companion
          </p>
        </div>

        {/* Stats Overview */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-8">
          <Card className="border-rose-200 bg-white/80 backdrop-blur-sm">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Cycle Status</p>
                  <p className="text-2xl font-bold text-rose-600">
                    {stats.currentPhase || "Not tracked"}
                  </p>
                  {stats.cycleDaysRemaining !== null && (
                    <p className="text-xs text-muted-foreground mt-1">
                      {stats.cycleDaysRemaining} days until next period
                    </p>
                  )}
                </div>
                <Calendar className="h-8 w-8 text-rose-600 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Cycles Logged</p>
                  <p className="text-2xl font-bold text-lavender-600">{stats.recentCycles}</p>
                  <p className="text-xs text-muted-foreground mt-1">Total cycles tracked</p>
                </div>
                <BarChart3 className="h-8 w-8 text-lavender-600 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-peach-200 bg-white/80 backdrop-blur-sm">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Health Profile</p>
                  <p className="text-2xl font-bold text-peach-600">
                    {stats.healthProfileComplete ? "Complete" : "Incomplete"}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {stats.healthProfileComplete ? "All set!" : "Complete your profile"}
                  </p>
                </div>
                <Heart className="h-8 w-8 text-peach-600 opacity-50" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-emerald-200 bg-white/80 backdrop-blur-sm">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Community</p>
                  <p className="text-2xl font-bold text-emerald-600">{stats.communityPosts}</p>
                  <p className="text-xs text-muted-foreground mt-1">Active discussions</p>
                </div>
                <Users className="h-8 w-8 text-emerald-600 opacity-50" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Cycle Predictions */}
        {(stats.nextPeriodDate || stats.ovulationDate) && (
          <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm mb-8">
            <CardHeader>
              <div className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-lavender-600" />
                <CardTitle>Upcoming Events</CardTitle>
              </div>
              <CardDescription>Your cycle predictions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                {stats.ovulationDate && (
                  <div className="flex items-center gap-4 p-4 rounded-lg bg-lavender-50 border border-lavender-200">
                    <div className="p-2 rounded-full bg-lavender-100">
                      <Target className="h-5 w-5 text-lavender-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-muted-foreground">Ovulation</p>
                      <p className="font-semibold text-lavender-700">
                        {formatDate(stats.ovulationDate, "long")}
                      </p>
                    </div>
                  </div>
                )}
                {stats.nextPeriodDate && (
                  <div className="flex items-center gap-4 p-4 rounded-lg bg-rose-50 border border-rose-200">
                    <div className="p-2 rounded-full bg-rose-100">
                      <Calendar className="h-5 w-5 text-rose-600" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium text-muted-foreground">Next Period</p>
                      <p className="font-semibold text-rose-700">
                        {formatDate(stats.nextPeriodDate, "long")}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Quick Actions Grid */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-foreground mb-4">Quick Actions</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {quickActions.map((action) => {
              const Icon = action.icon
              return (
                <Card
                  key={action.href}
                  className="border-lavender-200 bg-white/80 backdrop-blur-sm hover:shadow-lg transition-all cursor-pointer group"
                >
                  <Link href={action.href}>
                    <CardHeader>
                      <div className="flex items-center justify-between mb-2">
                        <div
                          className={`p-3 rounded-lg bg-${action.color}-100 group-hover:bg-${action.color}-200 transition-colors`}
                        >
                          <Icon className={`h-6 w-6 text-${action.color}-600`} />
                        </div>
                        <ArrowRight
                          className={`h-5 w-5 text-${action.color}-600 opacity-0 group-hover:opacity-100 transition-opacity`}
                        />
                      </div>
                      <CardTitle className={`text-${action.color}-600`}>{action.title}</CardTitle>
                      <CardDescription>{action.description}</CardDescription>
                    </CardHeader>
                  </Link>
                </Card>
              )
            })}
          </div>
        </div>

        {/* Health Insights */}
        {!stats.healthProfileComplete && (
          <Card className="border-amber-200 bg-amber-50/80 backdrop-blur-sm">
            <CardContent className="pt-6">
              <div className="flex items-center gap-4">
                <AlertCircle className="h-6 w-6 text-amber-600" />
                <div className="flex-1">
                  <p className="font-medium text-amber-900">
                    Complete your health profile for personalized insights
                  </p>
                  <p className="text-sm text-amber-700 mt-1">
                    Help us provide better recommendations by sharing your health information
                  </p>
                </div>
                <Button
                  variant="outline"
                  className="border-amber-300 text-amber-700 hover:bg-amber-100"
                  onClick={() => router.push("/health-profile")}
                >
                  Complete Profile
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  )
}
