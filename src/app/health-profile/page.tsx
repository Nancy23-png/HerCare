"use client"

import { useState, useEffect } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { Heart, Edit2, Save, X, Plus, Trash2 } from "lucide-react"
import { formatDate } from "@/lib/utils"

interface HealthProfile {
  id?: string
  age: number | null
  height: number | null
  weight: number | null
  cycleLength: number | null
  periodLength: number | null
  lastPeriodStart: string | null
  conditions: string[]
  medications: string[]
  emergencyContactName: string | null
  emergencyContactPhone: string | null
  emergencyContactRelationship: string | null
}

function HealthProfilePage() {
  const { toast } = useToast()
  const [profile, setProfile] = useState<HealthProfile>({
    age: null,
    height: null,
    weight: null,
    cycleLength: null,
    periodLength: null,
    lastPeriodStart: null,
    conditions: [],
    medications: [],
    emergencyContactName: null,
    emergencyContactPhone: null,
    emergencyContactRelationship: null,
  })
  const [isLoading, setIsLoading] = useState(true)
  const [isEditing, setIsEditing] = useState(false)
  const [newCondition, setNewCondition] = useState("")
  const [newMedication, setNewMedication] = useState("")

  useEffect(() => {
    fetchProfile()
  }, [])

  const fetchProfile = async () => {
    try {
      const accessToken = localStorage.getItem("accessToken")
      const response = await fetch("/api/health-profile", {
        headers: { Authorization: `Bearer ${accessToken}` },
      })

      if (response.ok) {
        const data = await response.json()
        if (data.healthProfile) {
          setProfile({
            age: data.healthProfile.age,
            height: data.healthProfile.height,
            weight: data.healthProfile.weight,
            cycleLength: data.healthProfile.cycleLength,
            periodLength: data.healthProfile.periodLength,
            lastPeriodStart: data.healthProfile.lastPeriodStart,
            conditions: data.healthProfile.conditions || [],
            medications: data.healthProfile.medications || [],
            emergencyContactName: data.healthProfile.emergencyContactName,
            emergencyContactPhone: data.healthProfile.emergencyContactPhone,
            emergencyContactRelationship: data.healthProfile.emergencyContactRelationship,
          })
        }
      }
    } catch (error) {
      console.error("Error fetching profile:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSave = async () => {
    try {
      const accessToken = localStorage.getItem("accessToken")
      const response = await fetch("/api/health-profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(profile),
      })

      if (response.ok) {
        toast({
          title: "Profile Updated",
          description: "Your health profile has been saved successfully.",
        })
        setIsEditing(false)
        fetchProfile()
      } else {
        throw new Error("Failed to save profile")
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to save profile",
        variant: "destructive",
      })
    }
  }

  const addCondition = () => {
    if (newCondition.trim()) {
      setProfile({
        ...profile,
        conditions: [...profile.conditions, newCondition.trim()],
      })
      setNewCondition("")
    }
  }

  const removeCondition = (index: number) => {
    setProfile({
      ...profile,
      conditions: profile.conditions.filter((_, i) => i !== index),
    })
  }

  const addMedication = () => {
    if (newMedication.trim()) {
      setProfile({
        ...profile,
        medications: [...profile.medications, newMedication.trim()],
      })
      setNewMedication("")
    }
  }

  const removeMedication = (index: number) => {
    setProfile({
      ...profile,
      medications: profile.medications.filter((_, i) => i !== index),
    })
  }

  const calculateBMI = () => {
    if (profile.height && profile.weight) {
      const heightInMeters = profile.height / 100
      const bmi = profile.weight / (heightInMeters * heightInMeters)
      return bmi.toFixed(1)
    }
    return null
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-rose-50 via-lavender-50 to-peach-50 flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-lavender-50 to-peach-50">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-foreground mb-2">Health Profile</h1>
            <p className="text-muted-foreground text-lg">
              Manage your health information and medical history
            </p>
          </div>
          {!isEditing ? (
            <Button onClick={() => setIsEditing(true)}>
              <Edit2 className="h-4 w-4 mr-2" />
              Edit Profile
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setIsEditing(false)}>
                <X className="h-4 w-4 mr-2" />
                Cancel
              </Button>
              <Button onClick={handleSave}>
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </Button>
            </div>
          )}
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Basic Information */}
          <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Heart className="h-5 w-5 text-rose-600" />
                <CardTitle>Basic Information</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="age">Age</Label>
                  {isEditing ? (
                    <Input
                      id="age"
                      type="number"
                      value={profile.age || ""}
                      onChange={(e) =>
                        setProfile({ ...profile, age: e.target.value ? parseInt(e.target.value) : null })
                      }
                    />
                  ) : (
                    <p className="mt-1">{profile.age || "Not set"}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="height">Height (cm)</Label>
                  {isEditing ? (
                    <Input
                      id="height"
                      type="number"
                      value={profile.height || ""}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          height: e.target.value ? parseInt(e.target.value) : null,
                        })
                      }
                    />
                  ) : (
                    <p className="mt-1">{profile.height || "Not set"}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="weight">Weight (kg)</Label>
                  {isEditing ? (
                    <Input
                      id="weight"
                      type="number"
                      step="0.1"
                      value={profile.weight || ""}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          weight: e.target.value ? parseFloat(e.target.value) : null,
                        })
                      }
                    />
                  ) : (
                    <p className="mt-1">{profile.weight || "Not set"}</p>
                  )}
                </div>
                <div>
                  <Label>BMI</Label>
                  <p className="mt-1 font-semibold">
                    {calculateBMI() || "Calculate with height & weight"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Cycle Information */}
          <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Heart className="h-5 w-5 text-lavender-600" />
                <CardTitle>Cycle Information</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="cycleLength">Average Cycle Length (days)</Label>
                {isEditing ? (
                  <Input
                    id="cycleLength"
                    type="number"
                    value={profile.cycleLength || ""}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        cycleLength: e.target.value ? parseInt(e.target.value) : null,
                      })
                    }
                  />
                ) : (
                  <p className="mt-1">{profile.cycleLength || "Not set"} days</p>
                )}
              </div>
              <div>
                <Label htmlFor="periodLength">Average Period Length (days)</Label>
                {isEditing ? (
                  <Input
                    id="periodLength"
                    type="number"
                    value={profile.periodLength || ""}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        periodLength: e.target.value ? parseInt(e.target.value) : null,
                      })
                    }
                  />
                ) : (
                  <p className="mt-1">{profile.periodLength || "Not set"} days</p>
                )}
              </div>
              <div>
                <Label htmlFor="lastPeriodStart">Last Period Start</Label>
                {isEditing ? (
                  <Input
                    id="lastPeriodStart"
                    type="date"
                    value={profile.lastPeriodStart || ""}
                    onChange={(e) =>
                      setProfile({ ...profile, lastPeriodStart: e.target.value || null })
                    }
                  />
                ) : (
                  <p className="mt-1">
                    {profile.lastPeriodStart ? formatDate(profile.lastPeriodStart, "long") : "Not set"}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Health Conditions */}
          <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle>Health Conditions</CardTitle>
              <CardDescription>Track your health conditions</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {profile.conditions.length > 0 && (
                <div className="space-y-2">
                  {profile.conditions.map((condition, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-2 rounded-lg bg-lavender-50 border border-lavender-200"
                    >
                      <span>{condition}</span>
                      {isEditing && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeCondition(index)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {isEditing && (
                <div className="flex gap-2">
                  <Input
                    placeholder="Add condition (e.g., PCOS, Endometriosis)"
                    value={newCondition}
                    onChange={(e) => setNewCondition(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && addCondition()}
                  />
                  <Button onClick={addCondition}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Medications */}
          <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <CardTitle>Medications</CardTitle>
              <CardDescription>Current medications and supplements</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {profile.medications.length > 0 && (
                <div className="space-y-2">
                  {profile.medications.map((medication, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-2 rounded-lg bg-peach-50 border border-peach-200"
                    >
                      <span>{medication}</span>
                      {isEditing && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeMedication(index)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>
              )}
              {isEditing && (
                <div className="flex gap-2">
                  <Input
                    placeholder="Add medication"
                    value={newMedication}
                    onChange={(e) => setNewMedication(e.target.value)}
                    onKeyPress={(e) => e.key === "Enter" && addMedication()}
                  />
                  <Button onClick={addMedication}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Emergency Contact */}
          <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm md:col-span-2">
            <CardHeader>
              <CardTitle>Emergency Contact</CardTitle>
              <CardDescription>Contact information for emergencies</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="emergencyContactName">Name</Label>
                  {isEditing ? (
                    <Input
                      id="emergencyContactName"
                      value={profile.emergencyContactName || ""}
                      onChange={(e) =>
                        setProfile({ ...profile, emergencyContactName: e.target.value || null })
                      }
                    />
                  ) : (
                    <p className="mt-1">{profile.emergencyContactName || "Not set"}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="emergencyContactPhone">Phone</Label>
                  {isEditing ? (
                    <Input
                      id="emergencyContactPhone"
                      type="tel"
                      value={profile.emergencyContactPhone || ""}
                      onChange={(e) =>
                        setProfile({ ...profile, emergencyContactPhone: e.target.value || null })
                      }
                    />
                  ) : (
                    <p className="mt-1">{profile.emergencyContactPhone || "Not set"}</p>
                  )}
                </div>
                <div>
                  <Label htmlFor="emergencyContactRelationship">Relationship</Label>
                  {isEditing ? (
                    <Input
                      id="emergencyContactRelationship"
                      value={profile.emergencyContactRelationship || ""}
                      onChange={(e) =>
                        setProfile({
                          ...profile,
                          emergencyContactRelationship: e.target.value || null,
                        })
                      }
                    />
                  ) : (
                    <p className="mt-1">{profile.emergencyContactRelationship || "Not set"}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

export default function HealthProfilePageWrapper() {
  return (
    <ProtectedRoute>
      <HealthProfilePage />
    </ProtectedRoute>
  )
}
