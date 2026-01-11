import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/middleware/auth"
import { query } from "@/lib/db"
import {
  calculateCyclePhase,
  getDayOfCycle,
} from "@/lib/cycle/calculations"
import {
  getWorkoutRecommendation,
  getNutritionRecommendation,
  getPCOSSafeNutrition,
} from "@/lib/fitness/recommendations"

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    // Get user's current cycle phase
    const healthProfileResult = await query(
      "SELECT last_period_start, cycle_length, conditions FROM health_profiles WHERE user_id = $1",
      [auth.user.userId]
    )

    if (!healthProfileResult.rows[0]?.last_period_start) {
      return NextResponse.json({
        error: "No cycle data available. Please log your period first.",
      })
    }

    const lastPeriodStart = new Date(healthProfileResult.rows[0].last_period_start)
    const cycleLength = healthProfileResult.rows[0].cycle_length || 28
    const conditions = healthProfileResult.rows[0].conditions || []
    const hasPCOS = conditions.includes("PCOS")

    const today = new Date()
    const dayOfCycle = getDayOfCycle(lastPeriodStart, today)
    const phase = calculateCyclePhase(dayOfCycle, cycleLength)

    // Get user's recent energy level from symptom logs
    const energyResult = await query(
      `SELECT energy FROM symptom_logs 
       WHERE user_id = $1 AND date >= CURRENT_DATE - INTERVAL '7 days'
       ORDER BY date DESC LIMIT 1`,
      [auth.user.userId]
    )

    const userEnergyLevel = energyResult.rows[0]?.energy || undefined

    // Get workout recommendations
    const workoutRec = getWorkoutRecommendation(phase, userEnergyLevel)

    // Get nutrition recommendations
    let nutritionRec = getNutritionRecommendation(phase)
    if (hasPCOS) {
      // Merge PCOS-safe recommendations
      const pcosRec = getPCOSSafeNutrition()
      nutritionRec = {
        ...nutritionRec,
        recommendedFoods: [
          ...nutritionRec.recommendedFoods,
          ...pcosRec.recommendedFoods,
        ],
        avoidFoods: [...nutritionRec.avoidFoods, ...pcosRec.avoidFoods],
      }
    }

    return NextResponse.json({
      cyclePhase: phase,
      dayOfCycle,
      workout: workoutRec,
      nutrition: nutritionRec,
    })
  } catch (error) {
    console.error("Get recommendations error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
