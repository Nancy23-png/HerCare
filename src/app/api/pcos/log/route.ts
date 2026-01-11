import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/middleware/auth"
import { query } from "@/lib/db"
import { v4 as uuidv4 } from "uuid"
import { z } from "zod"

const pcosLogSchema = z.object({
  date: z.string(), // ISO date string
  symptomIntensity: z.number().min(1).max(10).optional(),
  flareUp: z.boolean().optional(),
  weight: z.number().min(0).optional(),
  bmi: z.number().min(0).max(100).optional(),
  medicationTaken: z.boolean().optional(),
  notes: z.string().optional(),
})

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const body = await request.json()
    const validated = pcosLogSchema.parse(body)

    const date = new Date(validated.date)

    // Calculate BMI if weight is provided but BMI is not
    let bmi = validated.bmi
    if (validated.weight && !bmi) {
      const healthProfileResult = await query(
        "SELECT height FROM health_profiles WHERE user_id = $1",
        [auth.user.userId]
      )

      if (healthProfileResult.rows[0]?.height) {
        const heightInMeters = healthProfileResult.rows[0].height / 100
        bmi = parseFloat((validated.weight / (heightInMeters * heightInMeters)).toFixed(2))
      }
    }

    // Check if log already exists for this date
    const existingResult = await query(
      "SELECT id FROM pcos_logs WHERE user_id = $1 AND date = $2",
      [auth.user.userId, date]
    )

    if (existingResult.rows.length > 0) {
      // Update existing log
      await query(
        `UPDATE pcos_logs SET
         symptom_intensity = $1, flare_up = $2, weight = $3, bmi = $4,
         medication_taken = $5, notes = $6, updated_at = CURRENT_TIMESTAMP
         WHERE id = $7`,
        [
          validated.symptomIntensity || null,
          validated.flareUp || false,
          validated.weight || null,
          bmi || null,
          validated.medicationTaken || false,
          validated.notes || null,
          existingResult.rows[0].id,
        ]
      )
    } else {
      // Create new log
      await query(
        `INSERT INTO pcos_logs (
         id, user_id, date, symptom_intensity, flare_up, weight, bmi,
         medication_taken, notes
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          uuidv4(),
          auth.user.userId,
          date,
          validated.symptomIntensity || null,
          validated.flareUp || false,
          validated.weight || null,
          bmi || null,
          validated.medicationTaken || false,
          validated.notes || null,
        ]
      )
    }

    return NextResponse.json({ message: "PCOS log saved successfully" })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
    }

    console.error("PCOS log error:", error)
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
      id, date, symptom_intensity, flare_up, weight, bmi,
      medication_taken, notes, created_at, updated_at
     FROM pcos_logs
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

    const logs = result.rows.map((row: any) => ({
      id: row.id,
      date: row.date,
      symptomIntensity: row.symptom_intensity,
      flareUp: row.flare_up,
      weight: row.weight,
      bmi: row.bmi,
      medicationTaken: row.medication_taken,
      notes: row.notes,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }))

    return NextResponse.json({ logs })
  } catch (error) {
    console.error("Get PCOS logs error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
