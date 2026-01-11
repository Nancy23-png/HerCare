import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/middleware/auth"
import { query } from "@/lib/db"
import {
  predictNextPeriod,
  calculateAverageCycleLength,
  calculateOvulationDate,
  calculateFertileWindow,
} from "@/lib/cycle/calculations"
import { v4 as uuidv4 } from "uuid"

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    // Get user's last period and cycle history
    const healthProfileResult = await query(
      "SELECT last_period_start, cycle_length FROM health_profiles WHERE user_id = $1",
      [auth.user.userId]
    )

    if (!healthProfileResult.rows[0]?.last_period_start) {
      return NextResponse.json({
        error: "No period data available. Please log your period first.",
      })
    }

    const lastPeriodStart = new Date(healthProfileResult.rows[0].last_period_start)
    const defaultCycleLength = healthProfileResult.rows[0].cycle_length || 28

    // Get cycle history to calculate average
    const cycleHistoryResult = await query(
      `SELECT cycle_length FROM cycle_logs 
       WHERE user_id = $1 AND cycle_length IS NOT NULL
       ORDER BY period_start DESC
       LIMIT 6`,
      [auth.user.userId]
    )

    const cycleLengths = cycleHistoryResult.rows.map((row: any) => row.cycle_length)
    const averageCycleLength =
      cycleLengths.length > 0
        ? calculateAverageCycleLength(cycleLengths)
        : defaultCycleLength

    // Predict next period
    const predictedPeriodStart = predictNextPeriod(lastPeriodStart, averageCycleLength)
    const predictedPeriodEnd = new Date(predictedPeriodStart)
    predictedPeriodEnd.setDate(predictedPeriodEnd.getDate() + 5) // Assume 5-day period

    // Calculate ovulation
    const ovulationDate = calculateOvulationDate(predictedPeriodStart, averageCycleLength)
    const fertileWindow = calculateFertileWindow(predictedPeriodStart, averageCycleLength)

    // Calculate confidence score (more cycles = higher confidence)
    const confidenceScore = Math.min(0.5 + cycleLengths.length * 0.1, 0.95)

    // Store prediction
    await query(
      `INSERT INTO cycle_predictions (
       id, user_id, predicted_period_start, predicted_period_end,
       predicted_ovulation_date, confidence_score, cycle_length
       ) VALUES ($1, $2, $3, $4, $5, $6, $7)
       ON CONFLICT DO NOTHING`,
      [
        uuidv4(),
        auth.user.userId,
        predictedPeriodStart,
        predictedPeriodEnd,
        ovulationDate,
        confidenceScore,
        averageCycleLength,
      ]
    )

    return NextResponse.json({
      predictedPeriodStart: predictedPeriodStart.toISOString(),
      predictedPeriodEnd: predictedPeriodEnd.toISOString(),
      ovulationDate: ovulationDate.toISOString(),
      fertileWindow: {
        start: fertileWindow.start.toISOString(),
        end: fertileWindow.end.toISOString(),
      },
      averageCycleLength,
      confidenceScore,
    })
  } catch (error) {
    console.error("Get predictions error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
