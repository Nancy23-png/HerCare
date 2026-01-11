"use client"

import { useState, useEffect } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useToast } from "@/hooks/use-toast"
import { Users, Plus, X, Star } from "lucide-react"

function EmergencyContactsPage() {
  const { toast } = useToast()
  const [contacts, setContacts] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [showAddForm, setShowAddForm] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    relationship: "",
    isPrimary: false,
    canReceiveSos: true,
  })

  useEffect(() => {
    fetchContacts()
  }, [])

  const fetchContacts = async () => {
    try {
      const accessToken = localStorage.getItem("accessToken")

      const response = await fetch("/api/safety/emergency-contacts", {
        headers: { Authorization: `Bearer ${accessToken}` },
      })

      if (response.ok) {
        const data = await response.json()
        setContacts(data.contacts || [])
      }
    } catch (error) {
      console.error("Error fetching contacts:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const accessToken = localStorage.getItem("accessToken")

      const response = await fetch("/api/safety/emergency-contacts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        toast({
          title: "Contact Added",
          description: "Emergency contact has been added successfully.",
        })
        setShowAddForm(false)
        setFormData({
          name: "",
          phone: "",
          email: "",
          relationship: "",
          isPrimary: false,
          canReceiveSos: true,
        })
        fetchContacts()
      } else {
        throw new Error("Failed to add contact")
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to add contact",
        variant: "destructive",
      })
    }
  }

  const handleDeleteContact = async (id: string) => {
    if (!confirm("Are you sure you want to delete this emergency contact?")) {
      return
    }

    try {
      const accessToken = localStorage.getItem("accessToken")

      const response = await fetch(`/api/safety/emergency-contacts?id=${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${accessToken}` },
      })

      if (response.ok) {
        toast({
          title: "Contact Deleted",
          description: "Emergency contact has been removed.",
        })
        fetchContacts()
      } else {
        throw new Error("Failed to delete contact")
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete contact",
        variant: "destructive",
      })
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-lavender-50 to-peach-50">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-foreground mb-2">Emergency Contacts</h1>
            <p className="text-muted-foreground text-lg">
              Manage your emergency contacts for SOS alerts
            </p>
          </div>
          <Button onClick={() => setShowAddForm(!showAddForm)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Contact
          </Button>
        </div>

        {showAddForm && (
          <Card className="mb-6 border-lavender-200 bg-white/90 backdrop-blur-sm">
            <CardHeader>
              <CardTitle>Add Emergency Contact</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddContact} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Name *</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone *</Label>
                    <Input
                      id="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="relationship">Relationship</Label>
                    <Input
                      id="relationship"
                      value={formData.relationship}
                      onChange={(e) => setFormData({ ...formData, relationship: e.target.value })}
                      placeholder="e.g., Partner, Friend, Family"
                    />
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={formData.isPrimary}
                      onChange={(e) => setFormData({ ...formData, isPrimary: e.target.checked })}
                      className="rounded border-gray-300"
                    />
                    <span className="text-sm">Set as primary contact</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={formData.canReceiveSos}
                      onChange={(e) =>
                        setFormData({ ...formData, canReceiveSos: e.target.checked })
                      }
                      className="rounded border-gray-300"
                    />
                    <span className="text-sm">Can receive SOS alerts</span>
                  </label>
                </div>
                <div className="flex gap-2">
                  <Button type="submit">Add Contact</Button>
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
            <CardTitle>Your Emergency Contacts</CardTitle>
            <CardDescription>
              These contacts will be notified when you trigger an SOS alert
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <p className="text-muted-foreground">Loading...</p>
            ) : contacts.length === 0 ? (
              <div className="text-center py-8">
                <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground mb-4">No emergency contacts added yet.</p>
                <Button onClick={() => setShowAddForm(true)}>Add Your First Contact</Button>
              </div>
            ) : (
              <div className="space-y-3">
                {contacts.map((contact) => (
                  <div
                    key={contact.id}
                    className="flex items-center justify-between p-4 rounded-lg border border-lavender-200 bg-white"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-medium">{contact.name}</p>
                        {contact.isPrimary && (
                          <Star className="h-4 w-4 text-rose-600 fill-rose-600" />
                        )}
                      </div>
                      <div className="flex gap-4 mt-1 text-sm text-muted-foreground">
                        <span>{contact.phone}</span>
                        {contact.email && <span>{contact.email}</span>}
                        {contact.relationship && <span>{contact.relationship}</span>}
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteContact(contact.id)}
                    >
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

export default function EmergencyContactsPageWrapper() {
  return (
    <ProtectedRoute>
      <EmergencyContactsPage />
    </ProtectedRoute>
  )
}
