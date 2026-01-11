"use client"

import { useState, useEffect } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { Heart, Brain, AlertCircle, Users } from "lucide-react"
import { formatDate } from "@/lib/utils"
import Link from "next/link"

function MentalHealthDashboardPage() {
  const { toast } = useToast()
  const [moods, setMoods] = useState<any[]>([])
  const [assessments, setAssessments] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const accessToken = localStorage.getItem("accessToken")

      const [moodsRes, assessmentsRes] = await Promise.all([
        fetch("/api/mental-health/mood?limit=7", {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
        fetch("/api/mental-health/ppd-assessment", {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
      ])

      if (moodsRes.ok) {
        const data = await moodsRes.json()
        setMoods(data.moods || [])
      }

      if (assessmentsRes.ok) {
        const data = await assessmentsRes.json()
        setAssessments(data.assessments || [])
      }
    } catch (error) {
      console.error("Error fetching data:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const calculateMoodStats = () => {
    if (moods.length === 0) return null

    const recentMoods = moods.filter((m) => m.mood).map((m) => m.mood)
    const recentAnxiety = moods.filter((m) => m.anxiety).map((m) => m.anxiety)

    const avgMood = recentMoods.length > 0
      ? (recentMoods.reduce((a, b) => a + b, 0) / recentMoods.length).toFixed(1)
      : null

    const avgAnxiety = recentAnxiety.length > 0
      ? (recentAnxiety.reduce((a, b) => a + b, 0) / recentAnxiety.length).toFixed(1)
      : null

    return { avgMood, avgAnxiety }
  }

  const stats = calculateMoodStats()
  const latestAssessment = assessments[0]

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-lavender-50 to-peach-50">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">Mental Health & Wellness</h1>
          <p className="text-muted-foreground text-lg">
            Track your mood, manage your mental health, and find support
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* Quick Actions */}
          <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Heart className="h-5 w-5 text-rose-600" />
                <CardTitle>Quick Actions</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button className="w-full" asChild>
                <Link href="/mental-health/mood-journal">Log Mood</Link>
              </Button>
              <Button variant="outline" className="w-full" asChild>
                <Link href="/mental-health/ppd-assessment">PPD Assessment</Link>
              </Button>
              <Button variant="outline" className="w-full" asChild>
                <Link href="/mental-health/therapists">Find Support</Link>
              </Button>
            </CardContent>
          </Card>

          {/* Mood Stats */}
          {stats && (
            <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Brain className="h-5 w-5 text-lavender-600" />
                  <CardTitle>This Week</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {stats.avgMood && (
                  <div>
                    <p className="text-sm text-muted-foreground">Average Mood</p>
                    <p className="text-2xl font-bold">{stats.avgMood}/10</p>
                  </div>
                )}
                {stats.avgAnxiety && (
                  <div>
                    <p className="text-sm text-muted-foreground">Average Anxiety</p>
                    <p className="text-2xl font-bold">{stats.avgAnxiety}/10</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* PPD Assessment */}
          {latestAssessment && (
            <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-peach-600" />
                  <CardTitle>Latest Assessment</CardTitle>
                </div>
                <CardDescription>
                  {formatDate(latestAssessment.assessmentDate, "short")}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <div>
                  <p className="text-sm text-muted-foreground">EPDS Score</p>
                  <p className="text-2xl font-bold">{latestAssessment.score}/30</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Risk Level</p>
                  <p className={`font-medium capitalize ${
                    latestAssessment.riskLevel === "severe" || latestAssessment.riskLevel === "high"
                      ? "text-destructive"
                      : latestAssessment.riskLevel === "moderate"
                        ? "text-peach-600"
                        : "text-muted-foreground"
                  }`}>
                    {latestAssessment.riskLevel}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Recent Mood Logs */}
          <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm md:col-span-2 lg:col-span-3">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Recent Mood Logs</CardTitle>
                  <CardDescription>Your mental health tracking history</CardDescription>
                </div>
                <Button variant="outline" asChild>
                  <Link href="/mental-health/mood-journal">Log Mood</Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <p className="text-muted-foreground">Loading...</p>
              ) : moods.length === 0 ? (
                <div className="text-center py-8">
                  <Heart className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground mb-4">No mood logs yet.</p>
                  <Button asChild>
                    <Link href="/mental-health/mood-journal">Log Your First Mood</Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {moods.map((mood) => (
                    <div
                      key={mood.id}
                      className="flex items-center justify-between p-4 rounded-lg border border-lavender-200 bg-white"
                    >
                      <div className="flex-1">
                        <p className="font-medium">{formatDate(mood.date, "long")}</p>
                        <div className="flex gap-4 mt-1 text-sm text-muted-foreground">
                          {mood.mood && <span>Mood: {mood.mood}/10</span>}
                          {mood.anxiety && <span>Anxiety: {mood.anxiety}/10</span>}
                          {mood.stress && <span>Stress: {mood.stress}/10</span>}
                          {mood.energy && <span>Energy: {mood.energy}/10</span>}
                        </div>
                        {mood.tags && mood.tags.length > 0 && (
                          <div className="flex gap-2 mt-2">
                            {mood.tags.map((tag: string, idx: number) => (
                              <span
                                key={idx}
                                className="px-2 py-1 rounded-full text-xs bg-lavender-100 text-lavender-700"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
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

export default function MentalHealthPage() {
  return (
    <ProtectedRoute>
      <MentalHealthDashboardPage />
    </ProtectedRoute>
  )
}
