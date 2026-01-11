import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/middleware/auth"
import { query } from "@/lib/db"
import { calculateCyclePhase, getDayOfCycle } from "@/lib/cycle/calculations"
import { v4 as uuidv4 } from "uuid"
import { z } from "zod"

const workoutLogSchema = z.object({
  date: z.string(), // ISO date string
  activityType: z.string().min(1, "Activity type is required"),
  duration: z.number().min(1, "Duration must be at least 1 minute"),
  intensity: z.enum(["low", "medium", "high"]),
  caloriesBurned: z.number().optional(),
  notes: z.string().optional(),
})

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const body = await request.json()
    const validated = workoutLogSchema.parse(body)

    const date = new Date(validated.date)

    // Get user's cycle phase
    let cyclePhase: string | null = null
    const healthProfileResult = await query(
      "SELECT last_period_start, cycle_length FROM health_profiles WHERE user_id = $1",
      [auth.user.userId]
    )

    if (healthProfileResult.rows[0]?.last_period_start) {
      const lastPeriodStart = new Date(healthProfileResult.rows[0].last_period_start)
      const cycleLength = healthProfileResult.rows[0].cycle_length || 28
      const dayOfCycle = getDayOfCycle(lastPeriodStart, date)
      cyclePhase = calculateCyclePhase(dayOfCycle, cycleLength)
    }

    await query(
      `INSERT INTO fitness_logs (
       id, user_id, date, activity_type, duration, intensity,
       cycle_phase, calories_burned, notes
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        uuidv4(),
        auth.user.userId,
        date,
        validated.activityType,
        validated.duration,
        validated.intensity,
        cyclePhase,
        validated.caloriesBurned || null,
        validated.notes || null,
      ]
    )

    return NextResponse.json({ message: "Workout logged successfully" })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
    }

    console.error("Log workout error:", error)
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
      id, date, activity_type, duration, intensity, cycle_phase,
      calories_burned, notes, created_at, updated_at
     FROM fitness_logs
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

    const workouts = result.rows.map((row: any) => ({
      id: row.id,
      date: row.date,
      activityType: row.activity_type,
      duration: row.duration,
      intensity: row.intensity,
      cyclePhase: row.cycle_phase,
      caloriesBurned: row.calories_burned,
      notes: row.notes,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }))

    return NextResponse.json({ workouts })
  } catch (error) {
    console.error("Get workouts error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
