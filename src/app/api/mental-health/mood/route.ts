import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/middleware/auth"
import { query } from "@/lib/db"
import { v4 as uuidv4 } from "uuid"
import { z } from "zod"

const moodLogSchema = z.object({
  date: z.string(), // ISO date string
  mood: z.number().min(1).max(10).optional(),
  anxiety: z.number().min(1).max(10).optional(),
  stress: z.number().min(1).max(10).optional(),
  energy: z.number().min(1).max(10).optional(),
  sleepQuality: z.number().min(1).max(10).optional(),
  tags: z.array(z.string()).optional(),
  notes: z.string().optional(),
  isPostpartum: z.boolean().optional(),
  daysPostpartum: z.number().optional(),
})

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const body = await request.json()
    const validated = moodLogSchema.parse(body)

    const date = new Date(validated.date)

    // Check if log already exists for this date
    const existingResult = await query(
      "SELECT id FROM mood_logs WHERE user_id = $1 AND date = $2",
      [auth.user.userId, date]
    )

    if (existingResult.rows.length > 0) {
      // Update existing log
      await query(
        `UPDATE mood_logs SET
         mood = $1, anxiety = $2, stress = $3, energy = $4, sleep_quality = $5,
         tags = $6, notes = $7, is_postpartum = $8, days_postpartum = $9,
         updated_at = CURRENT_TIMESTAMP
         WHERE id = $10`,
        [
          validated.mood || null,
          validated.anxiety || null,
          validated.stress || null,
          validated.energy || null,
          validated.sleepQuality || null,
          validated.tags || null,
          validated.notes || null,
          validated.isPostpartum || false,
          validated.daysPostpartum || null,
          existingResult.rows[0].id,
        ]
      )
    } else {
      // Create new log
      await query(
        `INSERT INTO mood_logs (
         id, user_id, date, mood, anxiety, stress, energy, sleep_quality,
         tags, notes, is_postpartum, days_postpartum
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
        [
          uuidv4(),
          auth.user.userId,
          date,
          validated.mood || null,
          validated.anxiety || null,
          validated.stress || null,
          validated.energy || null,
          validated.sleepQuality || null,
          validated.tags || null,
          validated.notes || null,
          validated.isPostpartum || false,
          validated.daysPostpartum || null,
        ]
      )
    }

    // Check for crisis situations
    if (validated.mood && validated.mood <= 3) {
      // Could trigger crisis detection logic here
    }

    return NextResponse.json({ message: "Mood logged successfully" })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
    }

    console.error("Log mood error:", error)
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
    const startDate = searchParams.get("startDate")
    const endDate = searchParams.get("endDate")
    const limit = parseInt(searchParams.get("limit") || "30")

    let queryText = `SELECT 
      id, date, mood, anxiety, stress, energy, sleep_quality,
      tags, notes, is_postpartum, days_postpartum, created_at, updated_at
     FROM mood_logs
     WHERE user_id = $1`

    const params: any[] = [auth.user.userId]

    if (startDate) {
      queryText += " AND date >= $2"
      params.push(startDate)
      if (endDate) {
        queryText += " AND date <= $3"
        params.push(endDate)
      }
    }

    queryText += " ORDER BY date DESC LIMIT $" + (params.length + 1)
    params.push(limit)

    const result = await query(queryText, params)

    const moods = result.rows.map((row: any) => ({
      id: row.id,
      date: row.date,
      mood: row.mood,
      anxiety: row.anxiety,
      stress: row.stress,
      energy: row.energy,
      sleepQuality: row.sleep_quality,
      tags: row.tags || [],
      notes: row.notes,
      isPostpartum: row.is_postpartum,
      daysPostpartum: row.days_postpartum,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }))

    return NextResponse.json({ moods })
  } catch (error) {
    console.error("Get moods error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
