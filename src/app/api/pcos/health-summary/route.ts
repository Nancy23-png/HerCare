import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/middleware/auth"
import { query } from "@/lib/db"

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    // Get user and health profile
    const userResult = await query(
      `SELECT u.name, u.email, hp.*
       FROM users u
       LEFT JOIN health_profiles hp ON u.id = hp.user_id
       WHERE u.id = $1`,
      [auth.user.userId]
    )

    // Get recent cycle logs
    const cyclesResult = await query(
      `SELECT period_start, period_end, cycle_length, phase
       FROM cycle_logs
       WHERE user_id = $1
       ORDER BY period_start DESC
       LIMIT 6`,
      [auth.user.userId]
    )

    // Get recent PCOS logs
    const pcosResult = await query(
      `SELECT date, symptom_intensity, flare_up, weight, bmi
       FROM pcos_logs
       WHERE user_id = $1
       ORDER BY date DESC
       LIMIT 30`,
      [auth.user.userId]
    )

    // Get active medications
    const medicationsResult = await query(
      `SELECT name, dosage, frequency, time_of_day
       FROM medications
       WHERE user_id = $1 AND is_active = true`,
      [auth.user.userId]
    )

    // Get recent doctor visits
    const visitsResult = await query(
      `SELECT visit_date, doctor_name, specialty, diagnosis, treatment_plan
       FROM doctor_visits
       WHERE user_id = $1
       ORDER BY visit_date DESC
       LIMIT 5`,
      [auth.user.userId]
    )

    // Calculate statistics
    const cycles = cyclesResult.rows
    const averageCycleLength =
      cycles.length > 0
        ? Math.round(
            cycles.reduce((sum: number, c: any) => sum + (c.cycle_length || 28), 0) / cycles.length
          )
        : null

    const pcosLogs = pcosResult.rows
    const averageSymptomIntensity =
      pcosLogs.length > 0
        ? (
            pcosLogs.reduce(
              (sum: number, log: any) => sum + (log.symptom_intensity || 0),
              0
            ) / pcosLogs.length
          ).toFixed(1)
        : null

    const flareUpCount = pcosLogs.filter((log: any) => log.flare_up).length

    const summary = {
      user: {
        name: userResult.rows[0]?.name,
        email: userResult.rows[0]?.email,
        age: userResult.rows[0]?.age,
        height: userResult.rows[0]?.height,
        weight: userResult.rows[0]?.weight,
        conditions: userResult.rows[0]?.conditions || [],
      },
      cycles: {
        recent: cycles.map((c: any) => ({
          periodStart: c.period_start,
          periodEnd: c.period_end,
          cycleLength: c.cycle_length,
          phase: c.phase,
        })),
        averageCycleLength,
      },
      pcos: {
        recentLogs: pcosLogs.map((log: any) => ({
          date: log.date,
          symptomIntensity: log.symptom_intensity,
          flareUp: log.flare_up,
          weight: log.weight,
          bmi: log.bmi,
        })),
        averageSymptomIntensity,
        flareUpCount,
        totalLogs: pcosLogs.length,
      },
      medications: medicationsResult.rows.map((m: any) => ({
        name: m.name,
        dosage: m.dosage,
        frequency: m.frequency,
        timeOfDay: m.time_of_day || [],
      })),
      doctorVisits: visitsResult.rows.map((v: any) => ({
        visitDate: v.visit_date,
        doctorName: v.doctor_name,
        specialty: v.specialty,
        diagnosis: v.diagnosis,
        treatmentPlan: v.treatment_plan,
      })),
      generatedAt: new Date().toISOString(),
    }

    return NextResponse.json({ summary })
  } catch (error) {
    console.error("Generate health summary error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
