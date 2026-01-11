import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/middleware/auth"
import { query } from "@/lib/db"
import { calculatePPDRisk } from "@/lib/mental-health/ppd-assessment"
import { v4 as uuidv4 } from "uuid"
import { z } from "zod"

const assessmentSchema = z.object({
  answers: z.array(z.number().min(0).max(3)).length(10), // 10 EPDS questions
  symptoms: z.array(z.string()).optional(),
  notes: z.string().optional(),
})

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const body = await request.json()
    const validated = assessmentSchema.parse(body)

    // Calculate total score
    const totalScore = validated.answers.reduce((sum: number, answer: number) => sum + answer, 0)

    // Calculate risk level
    const riskAssessment = calculatePPDRisk(totalScore)

    // Store assessment
    await query(
      `INSERT INTO ppd_assessments (
       id, user_id, assessment_date, edinburgh_score, risk_level,
       symptoms, notes, recommended_action
       ) VALUES ($1, $2, CURRENT_DATE, $3, $4, $5, $6, $7)`,
      [
        uuidv4(),
        auth.user.userId,
        totalScore,
        riskAssessment.riskLevel,
        validated.symptoms || null,
        validated.notes || null,
        riskAssessment.recommendedAction,
      ]
    )

    return NextResponse.json({
      score: totalScore,
      riskLevel: riskAssessment.riskLevel,
      message: riskAssessment.message,
      recommendedAction: riskAssessment.recommendedAction,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
    }

    console.error("PPD assessment error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const result = await query(
      `SELECT 
        id, assessment_date, edinburgh_score, risk_level,
        symptoms, notes, recommended_action, created_at
       FROM ppd_assessments
       WHERE user_id = $1
       ORDER BY assessment_date DESC
       LIMIT 10`,
      [auth.user.userId]
    )

    const assessments = result.rows.map((row: any) => ({
      id: row.id,
      assessmentDate: row.assessment_date,
      score: row.edinburgh_score,
      riskLevel: row.risk_level,
      symptoms: row.symptoms || [],
      notes: row.notes,
      recommendedAction: row.recommended_action,
      createdAt: row.created_at,
    }))

    return NextResponse.json({ assessments })
  } catch (error) {
    console.error("Get PPD assessments error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
