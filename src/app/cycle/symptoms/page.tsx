"use client"

import { useState, useEffect } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { Heart, Smile, Zap, AlertCircle } from "lucide-react"

function SymptomLoggingPage() {
  const { toast } = useToast()
  const [date, setDate] = useState(new Date().toISOString().split("T")[0])
  const [formData, setFormData] = useState({
    mood: "",
    energy: "",
    pain: "",
    acne: false,
    cravings: [] as string[],
    notes: "",
  })
  const [isLoading, setIsLoading] = useState(false)

  const handleSliderChange = (field: "mood" | "energy" | "pain", value: string) => {
    setFormData({ ...formData, [field]: parseInt(value) })
  }

  const handleCravingsToggle = (craving: string) => {
    setFormData({
      ...formData,
      cravings: formData.cravings.includes(craving)
        ? formData.cravings.filter((c) => c !== craving)
        : [...formData.cravings, craving],
    })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const accessToken = localStorage.getItem("accessToken")

      const response = await fetch("/api/cycle/symptoms", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          date,
          mood: formData.mood ? parseInt(formData.mood) : undefined,
          energy: formData.energy ? parseInt(formData.energy) : undefined,
          pain: formData.pain ? parseInt(formData.pain) : undefined,
          acne: formData.acne,
          cravings: formData.cravings,
          notes: formData.notes || undefined,
        }),
      })

      if (response.ok) {
        toast({
          title: "Symptoms Logged",
          description: "Your symptoms have been saved successfully.",
        })
        // Reset form
        setFormData({
          mood: "",
          energy: "",
          pain: "",
          acne: false,
          cravings: [],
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
          <h1 className="text-4xl font-bold text-foreground mb-2">Log Symptoms</h1>
          <p className="text-muted-foreground text-lg">
            Track how you're feeling today
          </p>
        </div>

        <Card className="border-lavender-200 bg-white/90 backdrop-blur-sm shadow-lg">
          <CardHeader>
            <CardTitle>How are you feeling?</CardTitle>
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

              {/* Mood */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Smile className="h-5 w-5 text-rose-600" />
                  <Label htmlFor="mood">Mood (1-10)</Label>
                </div>
                <div className="space-y-2">
                  <input
                    type="range"
                    id="mood"
                    min="1"
                    max="10"
                    value={formData.mood || 5}
                    onChange={(e) => handleSliderChange("mood", e.target.value)}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Low</span>
                    <span className="font-medium">{formData.mood || 5}</span>
                    <span>High</span>
                  </div>
                </div>
              </div>

              {/* Energy */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-lavender-600" />
                  <Label htmlFor="energy">Energy Level (1-10)</Label>
                </div>
                <div className="space-y-2">
                  <input
                    type="range"
                    id="energy"
                    min="1"
                    max="10"
                    value={formData.energy || 5}
                    onChange={(e) => handleSliderChange("energy", e.target.value)}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Low</span>
                    <span className="font-medium">{formData.energy || 5}</span>
                    <span>High</span>
                  </div>
                </div>
              </div>

              {/* Pain */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-peach-600" />
                  <Label htmlFor="pain">Pain/Cramps (1-10)</Label>
                </div>
                <div className="space-y-2">
                  <input
                    type="range"
                    id="pain"
                    min="1"
                    max="10"
                    value={formData.pain || 1}
                    onChange={(e) => handleSliderChange("pain", e.target.value)}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>None</span>
                    <span className="font-medium">{formData.pain || 1}</span>
                    <span>Severe</span>
                  </div>
                </div>
              </div>

              {/* Acne */}
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="acne"
                  checked={formData.acne}
                  onChange={(e) => setFormData({ ...formData, acne: e.target.checked })}
                  className="rounded border-gray-300"
                />
                <Label htmlFor="acne" className="cursor-pointer">
                  Experiencing acne today
                </Label>
              </div>

              {/* Cravings */}
              <div className="space-y-2">
                <Label>Cravings (select all that apply)</Label>
                <div className="grid grid-cols-2 gap-2">
                  {["Sweet", "Salty", "Chocolate", "Carbs", "Dairy", "Other"].map((craving) => (
                    <button
                      key={craving}
                      type="button"
                      onClick={() => handleCravingsToggle(craving)}
                      className={`p-2 rounded-lg border text-sm transition-all ${
                        formData.cravings.includes(craving)
                          ? "border-primary bg-primary/5 text-primary"
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      {craving}
                    </button>
                  ))}
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-2">
                <Label htmlFor="notes">Notes (optional)</Label>
                <textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  placeholder="How are you feeling? Any other symptoms or notes?"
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

export default function SymptomsPage() {
  return (
    <ProtectedRoute>
      <SymptomLoggingPage />
    </ProtectedRoute>
  )
}
