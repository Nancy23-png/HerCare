"use client"

import { useState, useEffect } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { Activity, TrendingUp, Heart, Utensils } from "lucide-react"
import { formatDate } from "@/lib/utils"
import Link from "next/link"

function FitnessDashboardPage() {
  const { toast } = useToast()
  const [workouts, setWorkouts] = useState<any[]>([])
  const [recommendations, setRecommendations] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const accessToken = localStorage.getItem("accessToken")

      const [workoutsRes, recommendationsRes] = await Promise.all([
        fetch("/api/fitness/workouts?limit=10", {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
        fetch("/api/fitness/recommendations", {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
      ])

      if (workoutsRes.ok) {
        const data = await workoutsRes.json()
        setWorkouts(data.workouts || [])
      }

      if (recommendationsRes.ok) {
        const data = await recommendationsRes.json()
        setRecommendations(data)
      }
    } catch (error) {
      console.error("Error fetching data:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const calculateStats = () => {
    if (workouts.length === 0) return null

    const last7Days = workouts.filter((w) => {
      const workoutDate = new Date(w.date)
      const daysAgo = (Date.now() - workoutDate.getTime()) / (1000 * 60 * 60 * 24)
      return daysAgo <= 7
    })

    const totalMinutes = last7Days.reduce((sum, w) => sum + w.duration, 0)
    const totalCalories = last7Days.reduce((sum, w) => sum + (w.caloriesBurned || 0), 0)

    return {
      workoutsThisWeek: last7Days.length,
      totalMinutes,
      totalCalories,
    }
  }

  const stats = calculateStats()

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-lavender-50 to-peach-50">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">Fitness & Nutrition</h1>
          <p className="text-muted-foreground text-lg">
            Cycle-aware workouts and nutrition guidance
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* Quick Actions */}
          <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Activity className="h-5 w-5 text-rose-600" />
                <CardTitle>Quick Actions</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button className="w-full" asChild>
                <Link href="/fitness/log-workout">Log Workout</Link>
              </Button>
              <Button variant="outline" className="w-full" asChild>
                <Link href="/fitness/nutrition">Log Nutrition</Link>
              </Button>
            </CardContent>
          </Card>

          {/* Recommendations */}
          {recommendations && (
            <>
              <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Heart className="h-5 w-5 text-lavender-600" />
                    <CardTitle>Workout Recommendations</CardTitle>
                  </div>
                  <CardDescription>
                    Based on your {recommendations.cyclePhase} phase
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div>
                    <p className="text-sm text-muted-foreground">Recommended Activities</p>
                    <p className="font-medium">
                      {recommendations.workout.activities.join(", ")}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Intensity</p>
                    <p className="font-medium capitalize">{recommendations.workout.intensity}</p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Duration</p>
                    <p className="font-medium">{recommendations.workout.duration} minutes</p>
                  </div>
                  {recommendations.workout.recoveryNeeded && (
                    <div className="mt-2 p-2 rounded bg-peach-50 border border-peach-200">
                      <p className="text-xs text-peach-800">
                        💙 Recovery is important today. Be gentle with yourself.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Utensils className="h-5 w-5 text-peach-600" />
                    <CardTitle>Nutrition Guidance</CardTitle>
                  </div>
                  <CardDescription>
                    Phase-based recommendations
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div>
                    <p className="text-sm text-muted-foreground">Focus On</p>
                    <p className="text-sm font-medium">
                      {recommendations.nutrition.macronutrientFocus.replace(/_/g, " ")}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Hydration Goal</p>
                    <p className="font-medium">{recommendations.nutrition.hydrationGoal} ml</p>
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {/* Statistics */}
          {stats && (
            <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm md:col-span-2 lg:col-span-3">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-lavender-600" />
                  <CardTitle>This Week's Stats</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center">
                    <p className="text-2xl font-bold">{stats.workoutsThisWeek}</p>
                    <p className="text-sm text-muted-foreground">Workouts</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold">{stats.totalMinutes}</p>
                    <p className="text-sm text-muted-foreground">Minutes</p>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-bold">{stats.totalCalories}</p>
                    <p className="text-sm text-muted-foreground">Calories</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Recent Workouts */}
          <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm md:col-span-2 lg:col-span-3">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Recent Workouts</CardTitle>
                  <CardDescription>Your fitness activity history</CardDescription>
                </div>
                <Button variant="outline" asChild>
                  <Link href="/fitness/log-workout">Log Workout</Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <p className="text-muted-foreground">Loading...</p>
              ) : workouts.length === 0 ? (
                <div className="text-center py-8">
                  <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground mb-4">No workouts logged yet.</p>
                  <Button asChild>
                    <Link href="/fitness/log-workout">Log Your First Workout</Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {workouts.map((workout) => (
                    <div
                      key={workout.id}
                      className="flex items-center justify-between p-4 rounded-lg border border-lavender-200 bg-white"
                    >
                      <div className="flex-1">
                        <p className="font-medium">{workout.activityType}</p>
                        <div className="flex gap-4 mt-1 text-sm text-muted-foreground">
                          <span>{formatDate(workout.date, "short")}</span>
                          <span>{workout.duration} min</span>
                          <span className="capitalize">{workout.intensity}</span>
                          {workout.caloriesBurned && (
                            <span>{workout.caloriesBurned} cal</span>
                          )}
                        </div>
                      </div>
                      {workout.cyclePhase && (
                        <span className="px-3 py-1 rounded-full text-xs font-medium bg-rose-100 text-rose-700 capitalize">
                          {workout.cyclePhase}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

export default function FitnessPage() {
  return (
    <ProtectedRoute>
      <FitnessDashboardPage />
    </ProtectedRoute>
  )
}
