"use client"

import { useState, useEffect } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { Heart, Pill, Calendar, FileText, TrendingUp, AlertCircle } from "lucide-react"
import { formatDate } from "@/lib/utils"
import Link from "next/link"

function PCOSDashboardPage() {
  const { toast } = useToast()
  const [logs, setLogs] = useState<any[]>([])
  const [medications, setMedications] = useState<any[]>([])
  const [reminders, setReminders] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const accessToken = localStorage.getItem("accessToken")

      const [logsRes, medicationsRes, remindersRes] = await Promise.all([
        fetch("/api/pcos/log", {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
        fetch("/api/pcos/medications?activeOnly=true", {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
        fetch("/api/pcos/medications/reminders", {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
      ])

      if (logsRes.ok) {
        const logsData = await logsRes.json()
        setLogs(logsData.logs || [])
      }

      if (medicationsRes.ok) {
        const medicationsData = await medicationsRes.json()
        setMedications(medicationsData.medications || [])
      }

      if (remindersRes.ok) {
        const remindersData = await remindersRes.json()
        setReminders(remindersData.reminders || [])
      }
    } catch (error) {
      console.error("Error fetching data:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const calculateStats = () => {
    if (logs.length === 0) return null

    const recentLogs = logs.slice(0, 30)
    const avgIntensity =
      recentLogs.reduce((sum, log) => sum + (log.symptomIntensity || 0), 0) /
      recentLogs.filter((log) => log.symptomIntensity).length

    const flareUpCount = recentLogs.filter((log) => log.flareUp).length
    const avgWeight =
      recentLogs.reduce((sum, log) => sum + (log.weight || 0), 0) /
      recentLogs.filter((log) => log.weight).length

    return {
      avgIntensity: avgIntensity.toFixed(1),
      flareUpCount,
      avgWeight: avgWeight.toFixed(1),
    }
  }

  const stats = calculateStats()

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-lavender-50 to-peach-50">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">PCOS Care</h1>
          <p className="text-muted-foreground text-lg">
            Track your symptoms, medications, and health journey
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
                <Link href="/pcos/log">Log Symptoms</Link>
              </Button>
              <Button variant="outline" className="w-full" asChild>
                <Link href="/pcos/medications">Manage Medications</Link>
              </Button>
              <Button variant="outline" className="w-full" asChild>
                <Link href="/pcos/doctor-visits">Doctor Visits</Link>
              </Button>
            </CardContent>
          </Card>

          {/* Statistics */}
          {stats && (
            <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-lavender-600" />
                  <CardTitle>Your Stats</CardTitle>
                </div>
                <CardDescription>Last 30 days</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-sm text-muted-foreground">Avg Symptom Intensity</p>
                  <p className="text-2xl font-bold">{stats.avgIntensity}/10</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Flare-ups</p>
                  <p className="text-2xl font-bold">{stats.flareUpCount}</p>
                </div>
                {stats.avgWeight && (
                  <div>
                    <p className="text-sm text-muted-foreground">Avg Weight</p>
                    <p className="text-2xl font-bold">{stats.avgWeight} kg</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Medication Reminders */}
          {reminders.length > 0 && (
            <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Pill className="h-5 w-5 text-peach-600" />
                  <CardTitle>Medication Reminders</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {reminders.slice(0, 3).map((reminder, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-lg border ${
                      reminder.isPast && !reminder.taken
                        ? "border-destructive bg-destructive/5"
                        : "border-lavender-200 bg-lavender-50"
                    }`}
                  >
                    <p className="font-medium text-sm">{reminder.medicationName}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(reminder.scheduledTime).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                ))}
                {reminders.length > 3 && (
                  <Button variant="ghost" className="w-full text-sm" asChild>
                    <Link href="/pcos/medications">View All</Link>
                  </Button>
                )}
              </CardContent>
            </Card>
          )}

          {/* Recent Logs */}
          <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm md:col-span-2 lg:col-span-3">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Recent Symptom Logs</CardTitle>
                  <CardDescription>Your PCOS tracking history</CardDescription>
                </div>
                <Button variant="outline" asChild>
                  <Link href="/pcos/log">Log Symptoms</Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <p className="text-muted-foreground">Loading...</p>
              ) : logs.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground mb-4">
                    No symptom logs yet. Start tracking your PCOS symptoms!
                  </p>
                  <Button asChild>
                    <Link href="/pcos/log">Log Your First Entry</Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {logs.slice(0, 5).map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between p-4 rounded-lg border border-lavender-200 bg-white"
                    >
                      <div className="flex-1">
                        <p className="font-medium">{formatDate(log.date, "long")}</p>
                        <div className="flex gap-4 mt-1 text-sm text-muted-foreground">
                          {log.symptomIntensity && (
                            <span>Intensity: {log.symptomIntensity}/10</span>
                          )}
                          {log.flareUp && (
                            <span className="text-destructive font-medium">Flare-up</span>
                          )}
                          {log.weight && <span>Weight: {log.weight} kg</span>}
                          {log.bmi && <span>BMI: {log.bmi}</span>}
                        </div>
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

export default function PCOSPage() {
  return (
    <ProtectedRoute>
      <PCOSDashboardPage />
    </ProtectedRoute>
  )
}
