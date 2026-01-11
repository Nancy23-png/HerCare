import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/middleware/auth"
import { query } from "@/lib/db"
import { v4 as uuidv4 } from "uuid"
import { z } from "zod"

const sosSchema = z.object({
  locationLat: z.number().optional(),
  locationLng: z.number().optional(),
  locationAddress: z.string().optional(),
  alertType: z.enum(["sos", "silent_alert", "check_in"]).optional(),
})

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const body = await request.json()
    const validated = sosSchema.parse(body)

    // Get user's emergency contacts
    const contactsResult = await query(
      `SELECT id, name, phone, email, can_receive_sos
       FROM emergency_contacts
       WHERE user_id = $1 AND can_receive_sos = true`,
      [auth.user.userId]
    )

    const contacts = contactsResult.rows
    const contactIds = contacts.map((c: any) => c.id)

    // Create SOS log
    const sosId = uuidv4()
    await query(
      `INSERT INTO sos_logs (
       id, user_id, location_lat, location_lng, location_address,
       alert_type, contacts_notified
       ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        sosId,
        auth.user.userId,
        validated.locationLat || null,
        validated.locationLng || null,
        validated.locationAddress || null,
        validated.alertType || "sos",
        contactIds,
      ]
    )

    // TODO: Send SMS notifications to emergency contacts
    // TODO: Send push notifications
    // TODO: Integrate with emergency services if needed

    // Get user's emergency health info for sharing
    const healthProfileResult = await query(
      `SELECT emergency_contact_name, emergency_contact_phone, emergency_medical_info_encrypted
       FROM health_profiles
       WHERE user_id = $1`,
      [auth.user.userId]
    )

    return NextResponse.json({
      message: "SOS alert triggered",
      sosId,
      contactsNotified: contacts.length,
      location: validated.locationLat && validated.locationLng
        ? {
            lat: validated.locationLat,
            lng: validated.locationLng,
            address: validated.locationAddress,
          }
        : null,
      // In a real implementation, you would send actual notifications here
      notificationsSent: {
        sms: false, // Would be true after SMS is sent
        push: false, // Would be true after push notification is sent
      },
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
    }

    console.error("SOS trigger error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const result = await query(
      `SELECT 
        id, triggered_at, location_lat, location_lng, location_address,
        alert_type, contacts_notified, resolved_at, created_at
       FROM sos_logs
       WHERE user_id = $1
       ORDER BY triggered_at DESC
       LIMIT 20`,
      [auth.user.userId]
    )

    const sosLogs = result.rows.map((row: any) => ({
      id: row.id,
      triggeredAt: row.triggered_at,
      location: row.location_lat && row.location_lng
        ? {
            lat: row.location_lat,
            lng: row.location_lng,
            address: row.location_address,
          }
        : null,
      alertType: row.alert_type,
      contactsNotified: row.contacts_notified || [],
      resolvedAt: row.resolved_at,
      createdAt: row.created_at,
    }))

    return NextResponse.json({ sosLogs })
  } catch (error) {
    console.error("Get SOS logs error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const body = await request.json()
    const { sosId, resolved, resolutionNotes } = body

    if (!sosId) {
      return NextResponse.json({ error: "SOS ID required" }, { status: 400 })
    }

    await query(
      `UPDATE sos_logs 
       SET resolved_at = $1, resolution_notes = $2
       WHERE id = $3 AND user_id = $4`,
      [resolved ? new Date() : null, resolutionNotes || null, sosId, auth.user.userId]
    )

    return NextResponse.json({ message: "SOS log updated" })
  } catch (error) {
    console.error("Update SOS log error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
