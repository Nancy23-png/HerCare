"use client"

import { useState } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { Heart, Brain, Zap, Moon } from "lucide-react"

function MoodJournalPage() {
  const { toast } = useToast()
  const [date, setDate] = useState(new Date().toISOString().split("T")[0])
  const [formData, setFormData] = useState({
    mood: "",
    anxiety: "",
    stress: "",
    energy: "",
    sleepQuality: "",
    tags: [] as string[],
    notes: "",
    isPostpartum: false,
    daysPostpartum: "",
  })
  const [isLoading, setIsLoading] = useState(false)

  const availableTags = [
    "Happy",
    "Sad",
    "Anxious",
    "Overwhelmed",
    "Grateful",
    "Tired",
    "Energetic",
    "Calm",
    "Irritable",
    "Content",
  ]

  const handleTagToggle = (tag: string) => {
    setFormData({
      ...formData,
      tags: formData.tags.includes(tag)
        ? formData.tags.filter((t) => t !== tag)
        : [...formData.tags, tag],
    })
  }

  const handleSliderChange = (
    field: "mood" | "anxiety" | "stress" | "energy" | "sleepQuality",
    value: string
  ) => {
    setFormData({ ...formData, [field]: value })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)

    try {
      const accessToken = localStorage.getItem("accessToken")

      const response = await fetch("/api/mental-health/mood", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          date,
          mood: formData.mood ? parseInt(formData.mood) : undefined,
          anxiety: formData.anxiety ? parseInt(formData.anxiety) : undefined,
          stress: formData.stress ? parseInt(formData.stress) : undefined,
          energy: formData.energy ? parseInt(formData.energy) : undefined,
          sleepQuality: formData.sleepQuality ? parseInt(formData.sleepQuality) : undefined,
          tags: formData.tags,
          notes: formData.notes || undefined,
          isPostpartum: formData.isPostpartum,
          daysPostpartum: formData.daysPostpartum ? parseInt(formData.daysPostpartum) : undefined,
        }),
      })

      if (response.ok) {
        toast({
          title: "Mood Logged",
          description: "Your mood has been saved successfully.",
        })
        // Reset form
        setFormData({
          mood: "",
          anxiety: "",
          stress: "",
          energy: "",
          sleepQuality: "",
          tags: [],
          notes: "",
          isPostpartum: false,
          daysPostpartum: "",
        })
      } else {
        throw new Error("Failed to log mood")
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to log mood",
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
          <h1 className="text-4xl font-bold text-foreground mb-2">Mood Journal</h1>
          <p className="text-muted-foreground text-lg">
            How are you feeling today?
          </p>
        </div>

        <Card className="border-lavender-200 bg-white/90 backdrop-blur-sm shadow-lg">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Heart className="h-5 w-5 text-rose-600" />
              <CardTitle>Track Your Mood</CardTitle>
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

              {/* Mood */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Heart className="h-5 w-5 text-rose-600" />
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

              {/* Anxiety */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Brain className="h-5 w-5 text-lavender-600" />
                  <Label htmlFor="anxiety">Anxiety (1-10)</Label>
                </div>
                <div className="space-y-2">
                  <input
                    type="range"
                    id="anxiety"
                    min="1"
                    max="10"
                    value={formData.anxiety || 1}
                    onChange={(e) => handleSliderChange("anxiety", e.target.value)}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>None</span>
                    <span className="font-medium">{formData.anxiety || 1}</span>
                    <span>Severe</span>
                  </div>
                </div>
              </div>

              {/* Stress */}
              <div className="space-y-3">
                <Label htmlFor="stress">Stress Level (1-10)</Label>
                <div className="space-y-2">
                  <input
                    type="range"
                    id="stress"
                    min="1"
                    max="10"
                    value={formData.stress || 1}
                    onChange={(e) => handleSliderChange("stress", e.target.value)}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Low</span>
                    <span className="font-medium">{formData.stress || 1}</span>
                    <span>High</span>
                  </div>
                </div>
              </div>

              {/* Energy */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-peach-600" />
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

              {/* Sleep Quality */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Moon className="h-5 w-5 text-lavender-600" />
                  <Label htmlFor="sleepQuality">Sleep Quality (1-10)</Label>
                </div>
                <div className="space-y-2">
                  <input
                    type="range"
                    id="sleepQuality"
                    min="1"
                    max="10"
                    value={formData.sleepQuality || 5}
                    onChange={(e) => handleSliderChange("sleepQuality", e.target.value)}
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Poor</span>
                    <span className="font-medium">{formData.sleepQuality || 5}</span>
                    <span>Excellent</span>
                  </div>
                </div>
              </div>

              {/* Tags */}
              <div className="space-y-2">
                <Label>How are you feeling? (select all that apply)</Label>
                <div className="flex flex-wrap gap-2">
                  {availableTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleTagToggle(tag)}
                      className={`px-3 py-1 rounded-full text-sm border transition-all ${
                        formData.tags.includes(tag)
                          ? "border-primary bg-primary/5 text-primary"
                          : "border-border hover:border-primary/50"
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              {/* Postpartum */}
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="isPostpartum"
                    checked={formData.isPostpartum}
                    onChange={(e) =>
                      setFormData({ ...formData, isPostpartum: e.target.checked })
                    }
                    className="rounded border-gray-300"
                  />
                  <Label htmlFor="isPostpartum" className="cursor-pointer">
                    Postpartum period
                  </Label>
                </div>
                {formData.isPostpartum && (
                  <div className="ml-6">
                    <Label htmlFor="daysPostpartum">Days since birth</Label>
                    <Input
                      id="daysPostpartum"
                      type="number"
                      min="0"
                      value={formData.daysPostpartum}
                      onChange={(e) =>
                        setFormData({ ...formData, daysPostpartum: e.target.value })
                      }
                    />
                  </div>
                )}
              </div>

              {/* Notes */}
              <div className="space-y-2">
                <Label htmlFor="notes">Notes (optional)</Label>
                <textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  placeholder="How are you feeling? What's on your mind?"
                />
              </div>

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? "Saving..." : "Save Mood Entry"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default function MoodJournalPageWrapper() {
  return (
    <ProtectedRoute>
      <MoodJournalPage />
    </ProtectedRoute>
  )
}
