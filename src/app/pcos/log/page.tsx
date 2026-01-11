"use client"

import { useState } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { Heart, AlertCircle } from "lucide-react"

function PCOSLoggingPage() {
  const { toast } = useToast()
  const [date, setDate] = useState(new Date().toISOString().split("T")[0])
  const [formData, setFormData] = useState({
    symptomIntensity: "",
    flareUp: false,
    weight: "",
    medicationTaken: false,
    notes: "",
  })
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const accessToken = localStorage.getItem("accessToken")

      const response = await fetch("/api/pcos/log", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          date,
          symptomIntensity: formData.symptomIntensity ? parseInt(formData.symptomIntensity) : undefined,
          flareUp: formData.flareUp,
          weight: formData.weight ? parseFloat(formData.weight) : undefined,
          medicationTaken: formData.medicationTaken,
          notes: formData.notes || undefined,
        }),
      })

      if (response.ok) {
        toast({
          title: "Symptoms Logged",
          description: "Your PCOS symptoms have been saved successfully.",
        })
        // Reset form
        setFormData({
          symptomIntensity: "",
          flareUp: false,
          weight: "",
          medicationTaken: false,
          notes: "",
        })
      } else {
        throw new Error("Failed to log symptoms")
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to log symptoms",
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
          <h1 className="text-4xl font-bold text-foreground mb-2">Log PCOS Symptoms</h1>
          <p className="text-muted-foreground text-lg">
            Track how you're feeling and manage your PCOS journey
          </p>
        </div>

        <Card className="border-lavender-200 bg-white/90 backdrop-blur-sm shadow-lg">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Heart className="h-5 w-5 text-rose-600" />
              <CardTitle>How are you feeling today?</CardTitle>
            </div>
            <CardDescription>
              Your data is private and secure. Log as much or as little as you'd like.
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

              {/* Symptom Intensity */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-rose-600" />
                  <Label htmlFor="symptomIntensity">Symptom Intensity (1-10)</Label>
                </div>
                <div className="space-y-2">
                  <input
                    type="range"
                    id="symptomIntensity"
                    min="1"
                    max="10"
                    value={formData.symptomIntensity || 5}
                    onChange={(e) =>
                      setFormData({ ...formData, symptomIntensity: e.target.value })
                    }
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Mild</span>
                    <span className="font-medium">{formData.symptomIntensity || 5}</span>
                    <span>Severe</span>
                  </div>
                </div>
              </div>

              {/* Flare-up */}
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="flareUp"
                  checked={formData.flareUp}
                  onChange={(e) => setFormData({ ...formData, flareUp: e.target.checked })}
                  className="rounded border-gray-300"
                />
                <Label htmlFor="flareUp" className="cursor-pointer">
                  Experiencing a flare-up today
                </Label>
              </div>

              {/* Weight */}
              <div className="space-y-2">
                <Label htmlFor="weight">Weight (kg) - Optional</Label>
                <Input
                  id="weight"
                  type="number"
                  step="0.1"
                  placeholder="60.5"
                  value={formData.weight}
                  onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                />
                <p className="text-xs text-muted-foreground">
                  BMI will be calculated automatically if height is in your profile
                </p>
              </div>

              {/* Medication Taken */}
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="medicationTaken"
                  checked={formData.medicationTaken}
                  onChange={(e) =>
                    setFormData({ ...formData, medicationTaken: e.target.checked })
                  }
                  className="rounded border-gray-300"
                />
                <Label htmlFor="medicationTaken" className="cursor-pointer">
                  Took medication today
                </Label>
              </div>

              {/* Notes */}
              <div className="space-y-2">
                <Label htmlFor="notes">Notes (optional)</Label>
                <textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  placeholder="How are you feeling? Any specific symptoms or concerns?"
                />
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Saving..." : "Save Symptoms"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default function PCOSLogPage() {
  return (
    <ProtectedRoute>
      <PCOSLoggingPage />
    </ProtectedRoute>
  )
}
