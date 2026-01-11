import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/middleware/auth"
import { query } from "@/lib/db"
import { calculateCyclePhase, getDayOfCycle } from "@/lib/cycle/calculations"
import { v4 as uuidv4 } from "uuid"
import { z } from "zod"

const logPeriodSchema = z.object({
  periodStart: z.string(), // ISO date string
  periodEnd: z.string().optional(), // ISO date string
  notes: z.string().optional(),
})

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const body = await request.json()
    const validated = logPeriodSchema.parse(body)

    const periodStart = new Date(validated.periodStart)
    const periodEnd = validated.periodEnd ? new Date(validated.periodEnd) : null

    // Get user's average cycle length from health profile
    const healthProfileResult = await query(
      "SELECT cycle_length FROM health_profiles WHERE user_id = $1",
      [auth.user.userId]
    )

    const cycleLength = healthProfileResult.rows[0]?.cycle_length || 28
    const dayOfCycle = getDayOfCycle(periodStart)
    const phase = calculateCyclePhase(dayOfCycle, cycleLength)

    // Calculate cycle length if this is not the first period
    let calculatedCycleLength: number | null = null
    const lastPeriodResult = await query(
      `SELECT period_start FROM cycle_logs 
       WHERE user_id = $1 AND period_start < $2 
       ORDER BY period_start DESC LIMIT 1`,
      [auth.user.userId, periodStart.toISOString()]
    )

    if (lastPeriodResult.rows.length > 0) {
      const lastPeriodStart = new Date(lastPeriodResult.rows[0].period_start)
      const diffTime = periodStart.getTime() - lastPeriodStart.getTime()
      calculatedCycleLength = Math.floor(diffTime / (1000 * 60 * 60 * 24))
    }

    // Create cycle log
    await query(
      `INSERT INTO cycle_logs (id, user_id, period_start, period_end, cycle_length, phase, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        uuidv4(),
        auth.user.userId,
        periodStart,
        periodEnd,
        calculatedCycleLength,
        phase,
        validated.notes || null,
      ]
    )

    // Update health profile with last period start
    await query(
      `UPDATE health_profiles SET last_period_start = $1, updated_at = CURRENT_TIMESTAMP
       WHERE user_id = $2`,
      [periodStart, auth.user.userId]
    )

    return NextResponse.json({ message: "Period logged successfully" })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
    }

    console.error("Log period error:", error)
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
    const limit = parseInt(searchParams.get("limit") || "10")
    const offset = parseInt(searchParams.get("offset") || "0")

    const result = await query(
      `SELECT 
        cl.id, cl.period_start, cl.period_end, cl.cycle_length, cl.phase, cl.notes,
        cl.created_at, cl.updated_at
       FROM cycle_logs cl
       WHERE cl.user_id = $1
       ORDER BY cl.period_start DESC
       LIMIT $2 OFFSET $3`,
      [auth.user.userId, limit, offset]
    )

    const cycles = result.rows.map((row: any) => ({
      id: row.id,
      periodStart: row.period_start,
      periodEnd: row.period_end,
      cycleLength: row.cycle_length,
      phase: row.phase,
      notes: row.notes,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }))

    return NextResponse.json({ cycles })
  } catch (error) {
    console.error("Get cycles error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

const updateCycleSchema = z.object({
  cycleId: z.string().uuid(),
  periodStart: z.string(),
  periodEnd: z.string().optional(),
  notes: z.string().optional(),
})

export async function PUT(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const body = await request.json()
    const validated = updateCycleSchema.parse(body)

    // Verify the cycle belongs to the user
    const cycleCheck = await query(
      "SELECT user_id FROM cycle_logs WHERE id = $1",
      [validated.cycleId]
    )

    if (cycleCheck.rows.length === 0) {
      return NextResponse.json({ error: "Cycle not found" }, { status: 404 })
    }

    if (cycleCheck.rows[0].user_id !== auth.user.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
    }

    const periodStart = new Date(validated.periodStart)
    const periodEnd = validated.periodEnd ? new Date(validated.periodEnd) : null

    // Get user's average cycle length from health profile
    const healthProfileResult = await query(
      "SELECT cycle_length FROM health_profiles WHERE user_id = $1",
      [auth.user.userId]
    )

    const cycleLength = healthProfileResult.rows[0]?.cycle_length || 28
    const dayOfCycle = getDayOfCycle(periodStart)
    const phase = calculateCyclePhase(dayOfCycle, cycleLength)

    // Calculate cycle length if this is not the first period
    let calculatedCycleLength: number | null = null
    const lastPeriodResult = await query(
      `SELECT period_start FROM cycle_logs 
       WHERE user_id = $1 AND period_start < $2 AND id != $3
       ORDER BY period_start DESC LIMIT 1`,
      [auth.user.userId, periodStart.toISOString(), validated.cycleId]
    )

    if (lastPeriodResult.rows.length > 0) {
      const lastPeriodStart = new Date(lastPeriodResult.rows[0].period_start)
      const diffTime = periodStart.getTime() - lastPeriodStart.getTime()
      calculatedCycleLength = Math.floor(diffTime / (1000 * 60 * 60 * 24))
    }

    // Update cycle log
    await query(
      `UPDATE cycle_logs 
       SET period_start = $1, period_end = $2, cycle_length = $3, phase = $4, notes = $5, updated_at = CURRENT_TIMESTAMP
       WHERE id = $6`,
      [
        periodStart,
        periodEnd,
        calculatedCycleLength,
        phase,
        validated.notes || null,
        validated.cycleId,
      ]
    )

    return NextResponse.json({ message: "Cycle updated successfully" })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
    }

    console.error("Update cycle error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

const deleteCycleSchema = z.object({
  cycleId: z.string().uuid(),
})

export async function DELETE(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const body = await request.json()
    const validated = deleteCycleSchema.parse(body)

    // Verify the cycle belongs to the user
    const cycleCheck = await query(
      "SELECT user_id FROM cycle_logs WHERE id = $1",
      [validated.cycleId]
    )

    if (cycleCheck.rows.length === 0) {
      return NextResponse.json({ error: "Cycle not found" }, { status: 404 })
    }

    if (cycleCheck.rows[0].user_id !== auth.user.userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 })
    }

    // Delete cycle log
    await query("DELETE FROM cycle_logs WHERE id = $1", [validated.cycleId])

    return NextResponse.json({ message: "Cycle deleted successfully" })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
    }

    console.error("Delete cycle error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
