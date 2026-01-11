"use client"

import { useState } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { Activity } from "lucide-react"

function LogWorkoutPage() {
  const { toast } = useToast()
  const [date, setDate] = useState(new Date().toISOString().split("T")[0])
  const [formData, setFormData] = useState({
    activityType: "",
    duration: "",
    intensity: "medium" as "low" | "medium" | "high",
    caloriesBurned: "",
    notes: "",
  })
  const [isLoading, setIsLoading] = useState(false)

  const activityTypes = [
    "Cardio",
    "Strength Training",
    "Yoga",
    "Pilates",
    "Walking",
    "Running",
    "Cycling",
    "Swimming",
    "HIIT",
    "Dancing",
    "Other",
  ]

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const accessToken = localStorage.getItem("accessToken")

      const response = await fetch("/api/fitness/workouts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          date,
          activityType: formData.activityType,
          duration: parseInt(formData.duration),
          intensity: formData.intensity,
          caloriesBurned: formData.caloriesBurned ? parseInt(formData.caloriesBurned) : undefined,
          notes: formData.notes || undefined,
        }),
      })

      if (response.ok) {
        toast({
          title: "Workout Logged",
          description: "Your workout has been saved successfully.",
        })
        // Reset form
        setFormData({
          activityType: "",
          duration: "",
          intensity: "medium",
          caloriesBurned: "",
          notes: "",
        })
      } else {
        throw new Error("Failed to log workout")
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to log workout",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-lavender-50 to-peach-50">
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">Log Workout</h1>
          <p className="text-muted-foreground text-lg">
            Track your fitness activities
          </p>
        </div>

        <Card className="border-lavender-200 bg-white/90 backdrop-blur-sm shadow-lg">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-rose-600" />
              <CardTitle>What did you do today?</CardTitle>
            </div>
            <CardDescription>
              Your cycle phase will be automatically detected
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="date">Date</Label>
                <Input
                  id="date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="activityType">Activity Type *</Label>
                <select
                  id="activityType"
                  value={formData.activityType}
                  onChange={(e) => setFormData({ ...formData, activityType: e.target.value })}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  required
                >
                  <option value="">Select activity...</option>
                  {activityTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="duration">Duration (minutes) *</Label>
                  <Input
                    id="duration"
                    type="number"
                    min="1"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="intensity">Intensity *</Label>
                  <select
                    id="intensity"
                    value={formData.intensity}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        intensity: e.target.value as "low" | "medium" | "high",
                      })
                    }
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    required
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="caloriesBurned">Calories Burned (optional)</Label>
                <Input
                  id="caloriesBurned"
                  type="number"
                  min="0"
                  value={formData.caloriesBurned}
                  onChange={(e) => setFormData({ ...formData, caloriesBurned: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes (optional)</Label>
                <textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  placeholder="How did you feel? Any notes about your workout?"
                />
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Saving..." : "Save Workout"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default function LogWorkoutPageWrapper() {
  return (
    <ProtectedRoute>
      <LogWorkoutPage />
    </ProtectedRoute>
  )
}
