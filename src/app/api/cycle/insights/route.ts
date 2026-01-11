import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/middleware/auth"
import { query } from "@/lib/db"
import { detectIrregularCycle, calculateAverageCycleLength, getPhaseGuidance, calculateCyclePhase } from "@/lib/cycle/calculations"
import { v4 as uuidv4 } from "uuid"

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const insights: any[] = []

    // Get cycle history
    const cycleHistoryResult = await query(
      `SELECT cycle_length, period_start 
       FROM cycle_logs 
       WHERE user_id = $1 AND cycle_length IS NOT NULL
       ORDER BY period_start DESC
       LIMIT 12`,
      [auth.user.userId]
    )

    const cycleLengths = cycleHistoryResult.rows.map((row: any) => row.cycle_length)

    // Check for irregular cycles
    if (cycleLengths.length >= 3) {
      const isIrregular = detectIrregularCycle(cycleLengths)

      if (isIrregular) {
        const averageLength = calculateAverageCycleLength(cycleLengths)
        insights.push({
          id: uuidv4(),
          type: "irregular_cycle",
          title: "Irregular Cycle Detected",
          description: `Your cycles vary significantly. Average length: ${averageLength} days. Consider tracking more consistently or consulting with a healthcare provider.`,
          severity: "warning",
          createdAt: new Date().toISOString(),
        })
      }
    }

    // Get current cycle phase and guidance
    const healthProfileResult = await query(
      "SELECT last_period_start, cycle_length FROM health_profiles WHERE user_id = $1",
      [auth.user.userId]
    )

    if (healthProfileResult.rows[0]?.last_period_start) {
      const lastPeriodStart = new Date(healthProfileResult.rows[0].last_period_start)
      const cycleLength = healthProfileResult.rows[0].cycle_length || 28
      const today = new Date()
      const dayOfCycle = Math.floor((today.getTime() - lastPeriodStart.getTime()) / (1000 * 60 * 60 * 24)) + 1

      if (dayOfCycle > 0 && dayOfCycle <= cycleLength) {
        const phase = calculateCyclePhase(dayOfCycle, cycleLength)
        const guidance = getPhaseGuidance(phase)

        insights.push({
          id: uuidv4(),
          type: "phase_guidance",
          title: `You're in your ${phase} phase`,
          description: guidance,
          severity: "info",
          createdAt: new Date().toISOString(),
        })
      }
    }

    // Check for missed period
    if (cycleHistoryResult.rows.length > 0) {
      const lastPeriodStart = new Date(cycleHistoryResult.rows[0].period_start)
      const averageLength = calculateAverageCycleLength(cycleLengths)
      const expectedNextPeriod = new Date(lastPeriodStart)
      expectedNextPeriod.setDate(expectedNextPeriod.getDate() + averageLength)
      const today = new Date()

      if (today > expectedNextPeriod && today.getTime() - expectedNextPeriod.getTime() > 7 * 24 * 60 * 60 * 1000) {
        insights.push({
          id: uuidv4(),
          type: "missed_period",
          title: "Missed Period Alert",
          description: `Your period was expected around ${expectedNextPeriod.toLocaleDateString()}. If this is unusual for you, consider tracking your symptoms or consulting with a healthcare provider.`,
          severity: "alert",
          createdAt: new Date().toISOString(),
        })
      }
    }

    // Store insights in database
    for (const insight of insights) {
      await query(
        `INSERT INTO cycle_insights (id, user_id, insight_type, title, description, severity)
         VALUES ($1, $2, $3, $4, $5, $6)
         ON CONFLICT DO NOTHING`,
        [insight.id, auth.user.userId, insight.type, insight.title, insight.description, insight.severity]
      )
    }

    // Get unread insights from database
    const dbInsightsResult = await query(
      `SELECT id, insight_type, title, description, severity, created_at
       FROM cycle_insights
       WHERE user_id = $1 AND is_read = false
       ORDER BY created_at DESC
       LIMIT 10`,
      [auth.user.userId]
    )

    const dbInsights = dbInsightsResult.rows.map((row: any) => ({
      id: row.id,
      type: row.insight_type,
      title: row.title,
      description: row.description,
      severity: row.severity,
      createdAt: row.created_at,
    }))

    // Combine and deduplicate
    const allInsights = [...insights, ...dbInsights]
    const uniqueInsights = Array.from(
      new Map(allInsights.map((item) => [item.type, item])).values()
    )

    return NextResponse.json({ insights: uniqueInsights })
  } catch (error) {
    console.error("Get insights error:", error)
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
    const { insightId, isRead } = body

    if (!insightId) {
      return NextResponse.json({ error: "Insight ID required" }, { status: 400 })
    }

    await query(
      "UPDATE cycle_insights SET is_read = $1 WHERE id = $2 AND user_id = $3",
      [isRead !== undefined ? isRead : true, insightId, auth.user.userId]
    )

    return NextResponse.json({ message: "Insight updated" })
  } catch (error) {
    console.error("Update insight error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
