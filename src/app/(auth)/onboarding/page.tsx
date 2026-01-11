"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { ProtectedRoute } from "@/components/protected-route"
import { Heart, ArrowRight, Check } from "lucide-react"
import type { LifeStage } from "@/types"

const LIFESTAGES: { value: LifeStage; label: string; description: string }[] = [
  { value: "teen", label: "Teen", description: "13-18 years old" },
  { value: "adult", label: "Adult", description: "19-45 years old" },
  { value: "pcos", label: "PCOS", description: "Managing PCOS" },
  { value: "postpartum", label: "Postpartum", description: "Postpartum recovery" },
  { value: "fitness", label: "Fitness-Focused", description: "Active lifestyle" },
  { value: "menopause", label: "Menopause", description: "Menopause transition" },
]

function OnboardingPage() {
  const router = useRouter()
  const { toast } = useToast()
  const [step, setStep] = useState(1)
  const [isLoading, setIsLoading] = useState(false)
  const [formData, setFormData] = useState({
    lifeStage: "" as LifeStage | "",
    age: "",
    height: "",
    weight: "",
    cycleLength: "",
    periodLength: "",
    conditions: [] as string[],
  })

  const handleLifeStageSelect = (stage: LifeStage) => {
    setFormData({ ...formData, lifeStage: stage })
  }

  const handleConditionToggle = (condition: string) => {
    setFormData({
      ...formData,
      conditions: formData.conditions.includes(condition)
        ? formData.conditions.filter((c) => c !== condition)
        : [...formData.conditions, condition],
    })
  }

  const handleSubmit = async () => {
    setIsLoading(true)

    try {
      const accessToken = localStorage.getItem("accessToken")
      if (!accessToken) {
        router.push("/login")
        return
      }

      // Update user life stage
      await fetch("/api/user/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ lifeStage: formData.lifeStage }),
      })

      // Create health profile
      await fetch("/api/health-profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          age: formData.age ? parseInt(formData.age) : undefined,
          height: formData.height ? parseInt(formData.height) : undefined,
          weight: formData.weight ? parseFloat(formData.weight) : undefined,
          cycleLength: formData.cycleLength ? parseInt(formData.cycleLength) : undefined,
          periodLength: formData.periodLength ? parseInt(formData.periodLength) : undefined,
          conditions: formData.conditions,
        }),
      })

      toast({
        title: "Welcome to HerCare!",
        description: "Your profile has been set up successfully.",
      })

      router.push("/dashboard")
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Something went wrong",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-lavender-50 to-peach-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl border-lavender-200 bg-white/90 backdrop-blur-sm shadow-lg">
        <CardHeader className="text-center space-y-2">
          <div className="flex justify-center mb-4">
            <div className="rounded-full bg-gradient-to-br from-rose-100 to-lavender-100 p-3">
              <Heart className="h-8 w-8 text-rose-600" />
            </div>
          </div>
          <CardTitle className="text-3xl font-bold text-foreground">
            Let's Get Started
          </CardTitle>
          <CardDescription className="text-base">
            Help us personalize your experience
          </CardDescription>
          <div className="flex justify-center gap-2 mt-4">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className={`h-2 rounded-full transition-all ${
                  s <= step ? "bg-primary w-8" : "bg-muted w-2"
                }`}
              />
            ))}
          </div>
        </CardHeader>
        <CardContent>
          {step === 1 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold mb-4">What describes you best?</h3>
              <div className="grid grid-cols-2 gap-3">
                {LIFESTAGES.map((stage) => (
                  <button
                    key={stage.value}
                    type="button"
                    onClick={() => handleLifeStageSelect(stage.value)}
                    className={`p-4 rounded-lg border-2 text-left transition-all ${
                      formData.lifeStage === stage.value
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    <div className="font-medium">{stage.label}</div>
                    <div className="text-sm text-muted-foreground">{stage.description}</div>
                  </button>
                ))}
              </div>
              <Button
                onClick={() => setStep(2)}
                disabled={!formData.lifeStage}
                className="w-full"
              >
                Continue <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold mb-4">Basic Health Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="age">Age</Label>
                  <Input
                    id="age"
                    type="number"
                    placeholder="25"
                    value={formData.age}
                    onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="height">Height (cm)</Label>
                  <Input
                    id="height"
                    type="number"
                    placeholder="165"
                    value={formData.height}
                    onChange={(e) => setFormData({ ...formData, height: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="weight">Weight (kg)</Label>
                  <Input
                    id="weight"
                    type="number"
                    placeholder="60"
                    value={formData.weight}
                    onChange={(e) => setFormData({ ...formData, weight: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cycleLength">Cycle Length (days)</Label>
                  <Input
                    id="cycleLength"
                    type="number"
                    placeholder="28"
                    value={formData.cycleLength}
                    onChange={(e) => setFormData({ ...formData, cycleLength: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex gap-4">
                <Button variant="outline" onClick={() => setStep(1)} className="flex-1">
                  Back
                </Button>
                <Button onClick={() => setStep(3)} className="flex-1">
                  Continue <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h3 className="text-lg font-semibold mb-4">Health Conditions (Optional)</h3>
              <div className="space-y-2">
                {["PCOS", "Endometriosis", "Fibroids", "Thyroid Issues"].map((condition) => (
                  <button
                    key={condition}
                    type="button"
                    onClick={() => handleConditionToggle(condition)}
                    className={`w-full p-3 rounded-lg border-2 text-left transition-all flex items-center justify-between ${
                      formData.conditions.includes(condition)
                        ? "border-primary bg-primary/5"
                        : "border-border hover:border-primary/50"
                    }`}
                  >
                    <span>{condition}</span>
                    {formData.conditions.includes(condition) && (
                      <Check className="h-5 w-5 text-primary" />
                    )}
                  </button>
                ))}
              </div>
              <div className="flex gap-4">
                <Button variant="outline" onClick={() => setStep(2)} className="flex-1">
                  Back
                </Button>
                <Button onClick={handleSubmit} disabled={isLoading} className="flex-1">
                  {isLoading ? "Setting up..." : "Complete Setup"}
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default function OnboardingPageWrapper() {
  return (
    <ProtectedRoute>
      <OnboardingPage />
    </ProtectedRoute>
  )
}
