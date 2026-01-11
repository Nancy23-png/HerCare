"use client"

import { useState, useEffect } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Calendar as CalendarIcon, TrendingUp, Heart, AlertCircle, BarChart3, CalendarDays, Activity, Edit2, Trash2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { formatDate } from "@/lib/utils"
import Link from "next/link"
import { Calendar } from "@/components/ui/calendar"
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from "recharts"
import { format } from "date-fns"

interface Cycle {
  id: string
  periodStart: string
  periodEnd?: string
  cycleLength?: number
  phase?: string
}

function CycleTrackingPage() {
  const { toast } = useToast()
  const [cycles, setCycles] = useState<Cycle[]>([])
  const [predictions, setPredictions] = useState<any>(null)
  const [insights, setInsights] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  
  // Dialog states
  const [isLogDialogOpen, setIsLogDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [periodEndDate, setPeriodEndDate] = useState<Date | null>(null)
  const [editingCycle, setEditingCycle] = useState<Cycle | null>(null)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const accessToken = localStorage.getItem("accessToken")

      const [cyclesRes, predictionsRes, insightsRes] = await Promise.all([
        fetch("/api/cycle/log", {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
        fetch("/api/cycle/predictions", {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
        fetch("/api/cycle/insights", {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
      ])

      if (cyclesRes.ok) {
        const cyclesData = await cyclesRes.json()
        setCycles(cyclesData.cycles || [])
      }

      if (predictionsRes.ok) {
        const predictionsData = await predictionsRes.json()
        setPredictions(predictionsData)
      }

      if (insightsRes.ok) {
        const insightsData = await insightsRes.json()
        setInsights(insightsData.insights || [])
      }
    } catch (error) {
      console.error("Error fetching data:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleLogPeriod = async () => {
    try {
      const accessToken = localStorage.getItem("accessToken")
      const periodStart = format(selectedDate, "yyyy-MM-dd")
      const periodEnd = periodEndDate ? format(periodEndDate, "yyyy-MM-dd") : undefined

      const response = await fetch("/api/cycle/log", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          periodStart,
          periodEnd,
        }),
      })

      if (response.ok) {
        toast({
          title: "Period Logged",
          description: `Your period has been logged for ${formatDate(periodStart, "long")}.`,
        })
        setIsLogDialogOpen(false)
        setSelectedDate(new Date())
        setPeriodEndDate(null)
        fetchData()
      } else {
        const errorData = await response.json()
        throw new Error(errorData.error || "Failed to log period")
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to log period",
        variant: "destructive",
      })
    }
  }

  const handleEditCycle = (cycle: Cycle) => {
    setEditingCycle(cycle)
    setSelectedDate(new Date(cycle.periodStart))
    setPeriodEndDate(cycle.periodEnd ? new Date(cycle.periodEnd) : null)
    setIsEditDialogOpen(true)
  }

  const handleUpdateCycle = async () => {
    if (!editingCycle) return

    try {
      const accessToken = localStorage.getItem("accessToken")
      const periodStart = format(selectedDate, "yyyy-MM-dd")
      const periodEnd = periodEndDate ? format(periodEndDate, "yyyy-MM-dd") : undefined

      const response = await fetch(`/api/cycle/log`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          cycleId: editingCycle.id,
          periodStart,
          periodEnd,
        }),
      })

      if (response.ok) {
        toast({
          title: "Cycle Updated",
          description: "Your cycle has been updated successfully.",
        })
        setIsEditDialogOpen(false)
        setEditingCycle(null)
        setSelectedDate(new Date())
        setPeriodEndDate(null)
        fetchData()
      } else {
        const errorData = await response.json()
        throw new Error(errorData.error || "Failed to update cycle")
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update cycle",
        variant: "destructive",
      })
    }
  }

  const handleDeleteCycle = async (cycleId: string) => {
    if (!confirm("Are you sure you want to delete this cycle entry?")) return

    try {
      const accessToken = localStorage.getItem("accessToken")
      const response = await fetch(`/api/cycle/log`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ cycleId }),
      })

      if (response.ok) {
        toast({
          title: "Cycle Deleted",
          description: "The cycle entry has been deleted.",
        })
        fetchData()
      } else {
        throw new Error("Failed to delete cycle")
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete cycle",
        variant: "destructive",
      })
    }
  }

  // Prepare chart data
  const cycleChartData = cycles
    .slice(-6)
    .reverse()
    .map((cycle, index) => ({
      cycle: `Cycle ${cycles.length - index}`,
      length: cycle.cycleLength || 28,
      date: formatDate(cycle.periodStart, "short"),
    }))

  const phaseData = cycles.reduce((acc, cycle) => {
    const phase = cycle.phase || "Unknown"
    acc[phase] = (acc[phase] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  const phaseChartData = Object.entries(phaseData).map(([phase, count]) => ({
    phase,
    count,
  }))

  const COLORS = ["#ec4899", "#a855f7", "#f59e0b", "#10b981", "#3b82f6"]

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-lavender-50 to-peach-50">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">Cycle Tracking</h1>
          <p className="text-muted-foreground text-lg">
            Track your menstrual cycle and understand your body better
          </p>
        </div>

        <div className="grid gap-6">
          {/* Quick Actions & Predictions Row */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {/* Quick Actions */}
            <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <CalendarIcon className="h-5 w-5 text-rose-600" />
                  <CardTitle>Quick Actions</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button onClick={() => setIsLogDialogOpen(true)} className="w-full">
                  <CalendarDays className="h-4 w-4 mr-2" />
                  Log Period
                </Button>
                <Button variant="outline" className="w-full" asChild>
                  <Link href="/cycle/symptoms">
                    <Activity className="h-4 w-4 mr-2" />
                    Log Symptoms
                  </Link>
                </Button>
              </CardContent>
            </Card>

            {/* Current Status */}
            {predictions && (
              <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <Heart className="h-5 w-5 text-lavender-600" />
                    <CardTitle>Current Status</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div>
                    <p className="text-sm text-muted-foreground">Current Phase</p>
                    <p className="text-2xl font-bold text-lavender-600">
                      {predictions.currentPhase || "Not available"}
                    </p>
                  </div>
                  {predictions.daysUntilNextPeriod !== null && (
                    <div>
                      <p className="text-sm text-muted-foreground">Days Until Next Period</p>
                      <p className="text-xl font-semibold text-rose-600">
                        {predictions.daysUntilNextPeriod} days
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Predictions */}
            {predictions && (
              <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-lavender-600" />
                    <CardTitle>Predictions</CardTitle>
                  </div>
                  <CardDescription>Based on your cycle history</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {predictions.predictedPeriodStart && (
                    <div>
                      <p className="text-sm text-muted-foreground">Next Period</p>
                      <p className="font-semibold text-rose-600">
                        {formatDate(predictions.predictedPeriodStart, "long")}
                      </p>
                    </div>
                  )}
                  {predictions.ovulationDate && (
                    <div>
                      <p className="text-sm text-muted-foreground">Ovulation</p>
                      <p className="font-semibold text-lavender-600">
                        {formatDate(predictions.ovulationDate, "long")}
                      </p>
                    </div>
                  )}
                  {predictions.averageCycleLength && (
                    <div>
                      <p className="text-sm text-muted-foreground">Average Cycle</p>
                      <p className="font-semibold">{predictions.averageCycleLength} days</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Charts Row */}
          {cycles.length > 0 && (
            <div className="grid gap-6 md:grid-cols-2">
              {/* Cycle Length Chart */}
              <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-lavender-600" />
                    <CardTitle>Cycle Length Trend</CardTitle>
                  </div>
                  <CardDescription>Your cycle length over time</CardDescription>
                </CardHeader>
                <CardContent>
                  {cycleChartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={cycleChartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="cycle" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Line
                          type="monotone"
                          dataKey="length"
                          stroke="#ec4899"
                          strokeWidth={2}
                          name="Cycle Length (days)"
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-muted-foreground text-center py-8">
                      Not enough data to display chart
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Phase Distribution Chart */}
              <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-peach-600" />
                    <CardTitle>Phase Distribution</CardTitle>
                  </div>
                  <CardDescription>Distribution of cycle phases</CardDescription>
                </CardHeader>
                <CardContent>
                  {phaseChartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={phaseChartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="phase" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="count" name="Occurrences">
                          {phaseChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <p className="text-muted-foreground text-center py-8">
                      Not enough data to display chart
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* Insights */}
          {insights.length > 0 && (
            <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Heart className="h-5 w-5 text-peach-600" />
                  <CardTitle>Insights & Recommendations</CardTitle>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {insights.map((insight) => (
                    <div
                      key={insight.id}
                      className={`p-4 rounded-lg border ${
                        insight.severity === "alert"
                          ? "border-destructive bg-destructive/5"
                          : insight.severity === "warning"
                            ? "border-peach-300 bg-peach-50"
                            : "border-lavender-200 bg-lavender-50"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        {insight.severity === "alert" && (
                          <AlertCircle className="h-5 w-5 text-destructive mt-0.5 flex-shrink-0" />
                        )}
                        <div className="flex-1">
                          <p className="font-medium text-sm mb-1">{insight.title}</p>
                          <p className="text-xs text-muted-foreground">{insight.description}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Recent Cycles */}
          <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle>Cycle History</CardTitle>
              <CardDescription>Your complete cycle tracking history</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <p className="text-muted-foreground text-center py-8">Loading...</p>
              ) : cycles.length === 0 ? (
                <div className="text-center py-12">
                  <CalendarIcon className="h-16 w-16 text-muted-foreground mx-auto mb-4 opacity-50" />
                  <p className="text-muted-foreground mb-4 text-lg">
                    No cycles logged yet. Start tracking your period!
                  </p>
                  <Button onClick={() => setIsLogDialogOpen(true)} size="lg">
                    <CalendarDays className="h-5 w-5 mr-2" />
                    Log Your First Period
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {cycles.map((cycle) => (
                    <div
                      key={cycle.id}
                      className="flex items-center justify-between p-4 rounded-lg border border-lavender-200 bg-white hover:shadow-md transition-shadow"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <p className="font-semibold text-lg">
                            {formatDate(cycle.periodStart, "long")}
                          </p>
                          {cycle.phase && (
                            <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-rose-100 text-rose-700">
                              {cycle.phase}
                            </span>
                          )}
                        </div>
                        <div className="flex gap-4 text-sm text-muted-foreground">
                          {cycle.periodEnd && (
                            <span>Ended: {formatDate(cycle.periodEnd, "short")}</span>
                          )}
                          {cycle.cycleLength && (
                            <span>Length: {cycle.cycleLength} days</span>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditCycle(cycle)}
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDeleteCycle(cycle.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Log Period Dialog */}
      <Dialog open={isLogDialogOpen} onOpenChange={setIsLogDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Log Period</DialogTitle>
            <DialogDescription>
              Select the date when your period started. You can also add an end date if you know it.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Period Start Date</Label>
              <div className="mt-2 border rounded-lg">
                <Calendar
                  selected={selectedDate}
                  onSelect={(date) => date && setSelectedDate(date)}
                />
              </div>
            </div>
            <div>
              <Label>Period End Date (Optional)</Label>
              <div className="mt-2">
                <Input
                  type="date"
                  value={periodEndDate ? format(periodEndDate, "yyyy-MM-dd") : ""}
                  onChange={(e) =>
                    setPeriodEndDate(e.target.value ? new Date(e.target.value) : null)
                  }
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Leave empty if your period is still ongoing
                </p>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsLogDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleLogPeriod}>
              Log Period
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Cycle Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Cycle</DialogTitle>
            <DialogDescription>
              Update the period start and end dates for this cycle entry.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label>Period Start Date</Label>
              <div className="mt-2 border rounded-lg">
                <Calendar
                  selected={selectedDate}
                  onSelect={(date) => date && setSelectedDate(date)}
                />
              </div>
            </div>
            <div>
              <Label>Period End Date (Optional)</Label>
              <div className="mt-2">
                <Input
                  type="date"
                  value={periodEndDate ? format(periodEndDate, "yyyy-MM-dd") : ""}
                  onChange={(e) =>
                    setPeriodEndDate(e.target.value ? new Date(e.target.value) : null)
                  }
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateCycle}>
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default function CyclePage() {
  return (
    <ProtectedRoute>
      <CycleTrackingPage />
    </ProtectedRoute>
  )
}
