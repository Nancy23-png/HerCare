"use client"

import { useState, useEffect } from "react"
import { ProtectedRoute } from "@/components/protected-route"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { Shield, AlertTriangle, MapPin, Users, Phone } from "lucide-react"
import { formatDate } from "@/lib/utils"
import Link from "next/link"

function SafetyDashboardPage() {
  const { toast } = useToast()
  const [contacts, setContacts] = useState<any[]>([])
  const [sosLogs, setSosLogs] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const accessToken = localStorage.getItem("accessToken")

      const [contactsRes, sosRes] = await Promise.all([
        fetch("/api/safety/emergency-contacts", {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
        fetch("/api/safety/sos", {
          headers: { Authorization: `Bearer ${accessToken}` },
        }),
      ])

      if (contactsRes.ok) {
        const data = await contactsRes.json()
        setContacts(data.contacts || [])
      }

      if (sosRes.ok) {
        const data = await sosRes.json()
        setSosLogs(data.sosLogs || [])
      }
    } catch (error) {
      console.error("Error fetching data:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleSOS = async () => {
    if (!confirm("Are you sure you want to trigger an SOS alert? This will notify your emergency contacts.")) {
      return
    }

    try {
      const accessToken = localStorage.getItem("accessToken")

      // Get current location if available
      let location: { lat: number; lng: number } | null = null
      
      if (navigator.geolocation) {
        await new Promise<void>((resolve) => {
          navigator.geolocation.getCurrentPosition(
            (position) => {
              location = {
                lat: position.coords.latitude,
                lng: position.coords.longitude,
              }
              resolve()
            },
            () => {
              // Location not available, continue without it
              resolve()
            }
          )
        })
      }

      const requestBody: {
        locationLat?: number
        locationLng?: number
        alertType: string
      } = {
        alertType: "sos",
      }

      if (location !== null) {
        const loc = location as { lat: number; lng: number }
        requestBody.locationLat = loc.lat
        requestBody.locationLng = loc.lng
      }

      const response = await fetch("/api/safety/sos", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(requestBody),
      })

      if (response.ok) {
        const data = await response.json()
        toast({
          title: "SOS Alert Sent",
          description: `Your emergency contacts have been notified. ${data.contactsNotified} contacts notified.`,
        })
        fetchData()
      } else {
        throw new Error("Failed to trigger SOS")
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to trigger SOS alert",
        variant: "destructive",
      })
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-rose-50 via-lavender-50 to-peach-50">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-foreground mb-2">Safety & Emergency</h1>
          <p className="text-muted-foreground text-lg">
            Your safety is our priority. Help is always available.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {/* SOS Button - Prominent */}
          <Card className="border-destructive/50 bg-destructive/5 backdrop-blur-sm md:col-span-2 lg:col-span-3">
            <CardHeader>
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-6 w-6 text-destructive" />
                <CardTitle className="text-destructive">Emergency SOS</CardTitle>
              </div>
              <CardDescription>
                Tap the button below to send an emergency alert to your contacts
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                onClick={handleSOS}
                className="w-full h-16 text-lg bg-destructive hover:bg-destructive/90 text-destructive-foreground"
                size="lg"
              >
                <Shield className="h-6 w-6 mr-2" />
                Trigger SOS Alert
              </Button>
              <p className="text-xs text-muted-foreground mt-2 text-center">
                This will notify your emergency contacts and share your location
              </p>
            </CardContent>
          </Card>

          {/* Emergency Contacts */}
          <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-rose-600" />
                  <CardTitle>Emergency Contacts</CardTitle>
                </div>
                <Button variant="outline" size="sm" asChild>
                  <Link href="/safety/contacts">Manage</Link>
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {contacts.length === 0 ? (
                <div className="text-center py-4">
                  <p className="text-sm text-muted-foreground mb-2">No contacts added</p>
                  <Button variant="outline" size="sm" asChild>
                    <Link href="/safety/contacts">Add Contact</Link>
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  {contacts.slice(0, 3).map((contact) => (
                    <div
                      key={contact.id}
                      className="flex items-center justify-between p-2 rounded border border-lavender-200"
                    >
                      <div>
                        <p className="font-medium text-sm">{contact.name}</p>
                        <p className="text-xs text-muted-foreground">{contact.phone}</p>
                      </div>
                      {contact.isPrimary && (
                        <span className="px-2 py-1 rounded text-xs bg-rose-100 text-rose-700">
                          Primary
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick Actions */}
          <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-lavender-600" />
                <CardTitle>Quick Actions</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button variant="outline" className="w-full" asChild>
                <Link href="/safety/contacts">Manage Contacts</Link>
              </Button>
              <Button variant="outline" className="w-full" asChild>
                <Link href="/safety/location">Location Sharing</Link>
              </Button>
            </CardContent>
          </Card>

          {/* Recent SOS Logs */}
          <Card className="border-lavender-200 bg-white/80 backdrop-blur-sm md:col-span-2 lg:col-span-3">
            <CardHeader>
              <CardTitle>SOS History</CardTitle>
              <CardDescription>Your emergency alert history</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <p className="text-muted-foreground">Loading...</p>
              ) : sosLogs.length === 0 ? (
                <div className="text-center py-8">
                  <Shield className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No SOS alerts triggered yet.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {sosLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between p-4 rounded-lg border border-lavender-200 bg-white"
                    >
                      <div className="flex-1">
                        <p className="font-medium">
                          {formatDate(log.triggeredAt, "long")}
                          {log.triggeredAt && (
                            <> at {new Date(log.triggeredAt).toLocaleTimeString()}</>
                          )}
                        </p>
                        <div className="flex gap-4 mt-1 text-sm text-muted-foreground">
                          <span className="capitalize">{log.alertType}</span>
                          <span>{log.contactsNotified.length} contacts notified</span>
                          {log.resolvedAt && (
                            <span className="text-green-600">Resolved</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

export default function SafetyPage() {
  return (
    <ProtectedRoute>
      <SafetyDashboardPage />
    </ProtectedRoute>
  )
}
