"use client"

import { useState, useEffect } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { Calendar, Plus, FileText } from "lucide-react"
import { formatDate } from "@/lib/utils"

function DoctorVisitsPage() {
  const { toast } = useToast()
  const [visits, setVisits] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [formData, setFormData] = useState({
    doctorName: "",
    specialty: "",
    visitDate: new Date().toISOString().split("T")[0],
    visitType: "routine",
    notes: "",
    diagnosis: "",
    treatmentPlan: "",
    nextVisitDate: "",
  })

  useEffect(() => {
    fetchVisits()
  }, [])

  const fetchVisits = async () => {
    try {
      const accessToken = localStorage.getItem("accessToken")

      const response = await fetch("/api/pcos/doctor-visits", {
        headers: { Authorization: `Bearer ${accessToken}` },
      })

      if (response.ok) {
        const data = await response.json()
        setVisits(data.visits || [])
      }
    } catch (error) {
      console.error("Error fetching visits:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddVisit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const accessToken = localStorage.getItem("accessToken")

      const response = await fetch("/api/pcos/doctor-visits", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          doctorName: formData.doctorName || undefined,
          specialty: formData.specialty || undefined,
          visitDate: formData.visitDate,
          visitType: formData.visitType,
          notes: formData.notes || undefined,
          diagnosis: formData.diagnosis || undefined,
          treatmentPlan: formData.treatmentPlan || undefined,
          nextVisitDate: formData.nextVisitDate || undefined,
        }),
      })

      if (response.ok) {
        toast({
          title: "Visit Logged",
          description: "Doctor visit has been logged successfully.",
        })
        setShowAddForm(false)
        setFormData({
          doctorName: "",
          specialty: "",
          visitDate: new Date().toISOString().split("T")[0],
          visitType: "routine",
          notes: "",
          diagnosis: "",
          treatmentPlan: "",
          nextVisitDate: "",
        })
        fetchVisits()
      } else {
        throw new Error("Failed to log visit")
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to log visit",
        variant: "destructive",
      })
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-lavender-50 to-peach-50">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-foreground mb-2">Doctor Visits</h1>
            <p className="text-muted-foreground text-lg">
              Keep track of your medical appointments and notes
            </p>
          </div>
          <Button onClick={() => setShowAddForm(!showAddForm)}>
            <Plus className="h-4 w-4 mr-2" />
            Log Visit
          </Button>
        </div>

        {showAddForm && (
          <Card className="mb-6 border-lavender-200 bg-white/90 backdrop-blur-sm">
            <CardHeader>
              <CardTitle>Log Doctor Visit</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddVisit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="doctorName">Doctor Name</Label>
                    <Input
                      id="doctorName"
                      value={formData.doctorName}
                      onChange={(e) => setFormData({ ...formData, doctorName: e.target.value })}
                      placeholder="Dr. Smith"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="specialty">Specialty</Label>
                    <Input
                      id="specialty"
                      value={formData.specialty}
                      onChange={(e) => setFormData({ ...formData, specialty: e.target.value })}
                      placeholder="Gynecologist"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="visitDate">Visit Date *</Label>
                    <Input
                      id="visitDate"
                      type="date"
                      value={formData.visitDate}
                      onChange={(e) => setFormData({ ...formData, visitDate: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="visitType">Visit Type</Label>
                    <select
                      id="visitType"
                      value={formData.visitType}
                      onChange={(e) => setFormData({ ...formData, visitType: e.target.value })}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    >
                      <option value="routine">Routine</option>
                      <option value="follow_up">Follow-up</option>
                      <option value="emergency">Emergency</option>
                      <option value="consultation">Consultation</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="diagnosis">Diagnosis</Label>
                  <Input
                    id="diagnosis"
                    value={formData.diagnosis}
                    onChange={(e) => setFormData({ ...formData, diagnosis: e.target.value })}
                    placeholder="Diagnosis or findings..."
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="treatmentPlan">Treatment Plan</Label>
                  <textarea
                    id="treatmentPlan"
                    value={formData.treatmentPlan}
                    onChange={(e) => setFormData({ ...formData, treatmentPlan: e.target.value })}
                    className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm"
                    placeholder="Treatment plan, medications prescribed, recommendations..."
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notes">Notes</Label>
                  <textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="w-full min-h-[80px] rounded-md border border-input bg-background px-3 py-2 text-sm"
                    placeholder="Additional notes or observations..."
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="nextVisitDate">Next Visit Date</Label>
                  <Input
                    id="nextVisitDate"
                    type="date"
                    value={formData.nextVisitDate}
                    onChange={(e) => setFormData({ ...formData, nextVisitDate: e.target.value })}
                  />
                </div>
                <div className="flex gap-2">
                  <Button type="submit">Save Visit</Button>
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

        <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
          <CardHeader>
            <CardTitle>Visit History</CardTitle>
            <CardDescription>Your medical visit records</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-muted-foreground">Loading...</p>
            ) : visits.length === 0 ? (
              <div className="text-center py-8">
                <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground mb-4">No visits logged yet.</p>
                <Button onClick={() => setShowAddForm(true)}>Log Your First Visit</Button>
              </div>
            ) : (
              <div className="space-y-4">
                {visits.map((visit) => (
                  <div
                    key={visit.id}
                    className="p-4 rounded-lg border border-lavender-200 bg-white"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <p className="font-medium text-lg">
                          {visit.doctorName || "Doctor Visit"}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {visit.specialty && `${visit.specialty} • `}
                          {formatDate(visit.visitDate, "long")}
                        </p>
                      </div>
                      <span className="px-2 py-1 rounded-full text-xs font-medium bg-lavender-100 text-lavender-700">
                        {visit.visitType}
                      </span>
                    </div>
                    {visit.diagnosis && (
                      <div className="mt-2">
                        <p className="text-sm font-medium">Diagnosis:</p>
                        <p className="text-sm text-muted-foreground">{visit.diagnosis}</p>
                      </div>
                    )}
                    {visit.treatmentPlan && (
                      <div className="mt-2">
                        <p className="text-sm font-medium">Treatment Plan:</p>
                        <p className="text-sm text-muted-foreground">{visit.treatmentPlan}</p>
                      </div>
                    )}
                    {visit.notes && (
                      <div className="mt-2">
                        <p className="text-sm text-muted-foreground">{visit.notes}</p>
                      </div>
                    )}
                    {visit.nextVisitDate && (
                      <div className="mt-3 pt-3 border-t">
                        <p className="text-sm">
                          <span className="font-medium">Next visit:</span>{" "}
                          {formatDate(visit.nextVisitDate, "long")}
                        </p>
                      </div>
                    )}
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

export default function DoctorVisitsPageWrapper() {
  return (
    <ProtectedRoute>
      <DoctorVisitsPage />
    </ProtectedRoute>
  )
}
