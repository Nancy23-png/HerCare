import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/middleware/auth"
import { query } from "@/lib/db"
import { v4 as uuidv4 } from "uuid"
import { z } from "zod"

const locationSchema = z.object({
  lat: z.number(),
  lng: z.number(),
  address: z.string().optional(),
})

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const body = await request.json()
    const validated = locationSchema.parse(body)

    // Get active location sharing session
    const sessionResult = await query(
      `SELECT id FROM location_sharing_sessions
       WHERE user_id = $1 AND is_active = true AND expires_at > CURRENT_TIMESTAMP
       ORDER BY created_at DESC
       LIMIT 1`,
      [auth.user.userId]
    )

    if (sessionResult.rows.length > 0) {
      // Update existing session
      await query(
        `UPDATE location_sharing_sessions
         SET last_location_lat = $1, last_location_lng = $2,
             last_location_updated_at = CURRENT_TIMESTAMP
         WHERE id = $3`,
        [validated.lat, validated.lng, sessionResult.rows[0].id]
      )
    } else {
      // Create new session (if location sharing is enabled)
      const settingsResult = await query(
        "SELECT location_sharing_enabled FROM safety_settings WHERE user_id = $1",
        [auth.user.userId]
      )

      if (settingsResult.rows.length > 0 && settingsResult.rows[0].location_sharing_enabled) {
        const shareToken = uuidv4()
        const expiresAt = new Date()
        expiresAt.setHours(expiresAt.getHours() + 24) // 24 hour session

        await query(
          `INSERT INTO location_sharing_sessions (
           id, user_id, share_token, expires_at,
           last_location_lat, last_location_lng, last_location_updated_at
           ) VALUES ($1, $2, $3, $4, $5, $6, CURRENT_TIMESTAMP)`,
          [uuidv4(), auth.user.userId, shareToken, expiresAt, validated.lat, validated.lng]
        )
      }
    }

    return NextResponse.json({ message: "Location updated" })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
    }

    console.error("Update location error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const { searchParams } = new URL(request.url)
    const token = searchParams.get("token") // For sharing location with others

    if (token) {
      // Get location from sharing token
      const sessionResult = await query(
        `SELECT 
          last_location_lat, last_location_lng, last_location_updated_at,
          expires_at, is_active
         FROM location_sharing_sessions
         WHERE share_token = $1`,
        [token]
      )

      if (sessionResult.rows.length === 0) {
        return NextResponse.json({ error: "Invalid or expired sharing token" }, { status: 404 })
      }

      const session = sessionResult.rows[0]

      if (!session.is_active || new Date(session.expires_at) < new Date()) {
        return NextResponse.json({ error: "Sharing session expired" }, { status: 410 })
      }

      return NextResponse.json({
        location: session.last_location_lat && session.last_location_lng
          ? {
              lat: session.last_location_lat,
              lng: session.last_location_lng,
              updatedAt: session.last_location_updated_at,
            }
          : null,
      })
    }

    // Get user's own location sharing sessions
    const sessionsResult = await query(
      `SELECT 
        id, share_token, expires_at, is_active,
        last_location_lat, last_location_lng, last_location_updated_at
       FROM location_sharing_sessions
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 5`,
      [auth.user.userId]
    )

    const sessions = sessionsResult.rows.map((row: any) => ({
      id: row.id,
      shareToken: row.share_token,
      expiresAt: row.expires_at,
      isActive: row.is_active,
      location: row.last_location_lat && row.last_location_lng
        ? {
            lat: row.last_location_lat,
            lng: row.last_location_lng,
            updatedAt: row.last_location_updated_at,
          }
        : null,
    }))

    return NextResponse.json({ sessions })
  } catch (error) {
    console.error("Get location error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
