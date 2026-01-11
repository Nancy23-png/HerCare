"use client"

import { useState, useEffect } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { Pill, Plus, Clock, X } from "lucide-react"

function MedicationsPage() {
  const { toast } = useToast()
  const [medications, setMedications] = useState<any[]>([])
  const [reminders, setReminders] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    dosage: "",
    frequency: "daily",
    timeOfDay: [] as string[],
    notes: "",
  })

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const accessToken = localStorage.getItem("accessToken")

      const [medicationsRes, remindersRes] = await Promise.all([
        fetch("/api/pcos/medications?activeOnly=true", {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
        fetch("/api/pcos/medications/reminders", {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
      ])

      if (medicationsRes.ok) {
        const data = await medicationsRes.json()
        setMedications(data.medications || [])
      }

      if (remindersRes.ok) {
        const data = await remindersRes.json()
        setReminders(data.reminders || [])
      }
    } catch (error) {
      console.error("Error fetching data:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddMedication = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const accessToken = localStorage.getItem("accessToken")

      const response = await fetch("/api/pcos/medications", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        toast({
          title: "Medication Added",
          description: "Your medication has been added successfully.",
        })
        setShowAddForm(false)
        setFormData({
          name: "",
          dosage: "",
          frequency: "daily",
          timeOfDay: [],
          notes: "",
        })
        fetchData()
      } else {
        throw new Error("Failed to add medication")
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to add medication",
        variant: "destructive",
      })
    }
  }

  const handleMarkTaken = async (medicationId: string, scheduledTime: string, taken: boolean) => {
    try {
      const accessToken = localStorage.getItem("accessToken")

      await fetch("/api/pcos/medications/reminders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          medicationId,
          scheduledTime,
          taken,
        }),
      })

      fetchData()
    } catch (error) {
      console.error("Error updating reminder:", error)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-lavender-50 to-peach-50">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-foreground mb-2">Medications</h1>
            <p className="text-muted-foreground text-lg">
              Manage your medications and reminders
            </p>
          </div>
          <Button onClick={() => setShowAddForm(!showAddForm)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Medication
          </Button>
        </div>

        {showAddForm && (
          <Card className="mb-6 border-lavender-200 bg-white/90 backdrop-blur-sm">
            <CardHeader>
              <CardTitle>Add New Medication</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddMedication} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Medication Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                    placeholder="e.g., Metformin"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="dosage">Dosage</Label>
                    <Input
                      id="dosage"
                      value={formData.dosage}
                      onChange={(e) => setFormData({ ...formData, dosage: e.target.value })}
                      placeholder="e.g., 500mg"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="frequency">Frequency</Label>
                    <select
                      id="frequency"
                      value={formData.frequency}
                      onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="daily">Daily</option>
                      <option value="twice_daily">Twice Daily</option>
                      <option value="three_times_daily">Three Times Daily</option>
                      <option value="weekly">Weekly</option>
                      <option value="as_needed">As Needed</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Time of Day</Label>
                  <div className="flex gap-2 flex-wrap">
                    {["08:00", "12:00", "18:00", "20:00"].map((time) => (
                      <button
                        key={time}
                        type="button"
                        onClick={() => {
                          const times = formData.timeOfDay.includes(time)
                            ? formData.timeOfDay.filter((t) => t !== time)
                            : [...formData.timeOfDay, time]
                          setFormData({ ...formData, timeOfDay: times })
                        }}
                        className={`px-3 py-1 rounded-lg border text-sm ${
                          formData.timeOfDay.includes(time)
                            ? "border-primary bg-primary/5 text-primary"
                            : "border-border"
                        }`}
                      >
                        {time}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notes">Notes</Label>
                  <textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="w-full min-h-[80px] rounded-md border border-input bg-background px-3 py-2 text-sm"
                    placeholder="Any additional notes..."
                  />
                </div>
                <div className="flex gap-2">
                  <Button type="submit">Add Medication</Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowAddForm(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Reminders */}
        {reminders.length > 0 && (
          <Card className="mb-6 border-lavender-200 bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Clock className="h-5 w-5 text-peach-600" />
                <CardTitle>Today's Reminders</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {reminders.map((reminder, idx) => (
                <div
                  key={idx}
                  className={`flex items-center justify-between p-3 rounded-lg border ${
                    reminder.isPast && !reminder.taken
                      ? "border-destructive bg-destructive/5"
                      : "border-lavender-200 bg-white"
                  }`}
                >
                  <div>
                    <p className="font-medium">{reminder.medicationName}</p>
                    <p className="text-sm text-muted-foreground">
                      {new Date(reminder.scheduledTime).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  {!reminder.taken && (
                    <Button
                      size="sm"
                      onClick={() =>
                        handleMarkTaken(reminder.medicationId, reminder.scheduledTime, true)
                      }
                    >
                      Mark Taken
                    </Button>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Medications List */}
        <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle>Your Medications</CardTitle>
            <CardDescription>Active medications and schedules</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-muted-foreground">Loading...</p>
            ) : medications.length === 0 ? (
              <div className="text-center py-8">
                <Pill className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground mb-4">No medications added yet.</p>
                <Button onClick={() => setShowAddForm(true)}>Add Your First Medication</Button>
              </div>
            ) : (
              <div className="space-y-3">
                {medications.map((med) => (
                  <div
                    key={med.id}
                    className="flex items-center justify-between p-4 rounded-lg border border-lavender-200 bg-white"
                  >
                    <div className="flex-1">
                      <p className="font-medium">{med.name}</p>
                      <div className="flex gap-4 mt-1 text-sm text-muted-foreground">
                        {med.dosage && <span>{med.dosage}</span>}
                        {med.frequency && <span>{med.frequency}</span>}
                        {med.timeOfDay.length > 0 && (
                          <span>{med.timeOfDay.join(", ")}</span>
                        )}
                      </div>
                    </div>
                    <Button variant="ghost" size="sm">
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export default function MedicationsPageWrapper() {
  return (
    <ProtectedRoute>
      <MedicationsPage />
    </ProtectedRoute>
  )
}
