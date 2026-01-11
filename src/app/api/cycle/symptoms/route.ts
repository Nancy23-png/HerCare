import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/middleware/auth"
import { query } from "@/lib/db"
import { v4 as uuidv4 } from "uuid"
import { z } from "zod"

const symptomLogSchema = z.object({
  date: z.string(), // ISO date string
  mood: z.number().min(1).max(10).optional(),
  energy: z.number().min(1).max(10).optional(),
  pain: z.number().min(1).max(10).optional(),
  acne: z.boolean().optional(),
  cravings: z.array(z.string()).optional(),
  notes: z.string().optional(),
  cycleLogId: z.string().uuid().optional(),
})

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const body = await request.json()
    const validated = symptomLogSchema.parse(body)

    const date = new Date(validated.date)

    // Find associated cycle log if not provided
    let cycleLogId = validated.cycleLogId

    if (!cycleLogId) {
      const cycleResult = await query(
        `SELECT id FROM cycle_logs 
         WHERE user_id = $1 
           AND period_start <= $2 
           AND (period_end IS NULL OR period_end >= $2)
         ORDER BY period_start DESC 
         LIMIT 1`,
        [auth.user.userId, date]
      )

      if (cycleResult.rows.length > 0) {
        cycleLogId = cycleResult.rows[0].id
      }
    }

    // Check if symptom log already exists for this date
    const existingResult = await query(
      "SELECT id FROM symptom_logs WHERE user_id = $1 AND date = $2",
      [auth.user.userId, date]
    )

    if (existingResult.rows.length > 0) {
      // Update existing log
      await query(
        `UPDATE symptom_logs SET
         mood = $1, energy = $2, pain = $3, acne = $4, 
         cravings = $5, notes = $6, cycle_log_id = $7, updated_at = CURRENT_TIMESTAMP
         WHERE id = $8`,
        [
          validated.mood || null,
          validated.energy || null,
          validated.pain || null,
          validated.acne || null,
          validated.cravings || null,
          validated.notes || null,
          cycleLogId,
          existingResult.rows[0].id,
        ]
      )
    } else {
      // Create new log
      await query(
        `INSERT INTO symptom_logs (
         id, cycle_log_id, user_id, date, mood, energy, pain, acne, cravings, notes
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          uuidv4(),
          cycleLogId,
          auth.user.userId,
          date,
          validated.mood || null,
          validated.energy || null,
          validated.pain || null,
          validated.acne || null,
          validated.cravings || null,
          validated.notes || null,
        ]
      )
    }

    return NextResponse.json({ message: "Symptoms logged successfully" })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
    }

    console.error("Log symptoms error:", error)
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

    let queryText = `SELECT 
      sl.id, sl.date, sl.mood, sl.energy, sl.pain, sl.acne, 
      sl.cravings, sl.notes, sl.created_at, sl.updated_at
     FROM symptom_logs sl
     WHERE sl.user_id = $1`

    const params: any[] = [auth.user.userId]

    if (startDate) {
      queryText += " AND sl.date >= $2"
      params.push(startDate)
      if (endDate) {
        queryText += " AND sl.date <= $3"
        params.push(endDate)
      }
    }

    queryText += " ORDER BY sl.date DESC"

    const result = await query(queryText, params)

    const symptoms = result.rows.map((row: any) => ({
      id: row.id,
      date: row.date,
      mood: row.mood,
      energy: row.energy,
      pain: row.pain,
      acne: row.acne,
      cravings: row.cravings || [],
      notes: row.notes,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }))

    return NextResponse.json({ symptoms })
  } catch (error) {
    console.error("Get symptoms error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
