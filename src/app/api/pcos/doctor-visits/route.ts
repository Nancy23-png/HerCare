import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/middleware/auth"
import { query } from "@/lib/db"
import { v4 as uuidv4 } from "uuid"
import { z } from "zod"

const doctorVisitSchema = z.object({
  doctorName: z.string().optional(),
  specialty: z.string().optional(),
  visitDate: z.string(), // ISO date string
  visitType: z.enum(["routine", "follow_up", "emergency", "consultation"]).optional(),
  notes: z.string().optional(),
  diagnosis: z.string().optional(),
  treatmentPlan: z.string().optional(),
  nextVisitDate: z.string().optional(),
})

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const body = await request.json()
    const validated = doctorVisitSchema.parse(body)

    await query(
      `INSERT INTO doctor_visits (
       id, user_id, doctor_name, specialty, visit_date, visit_type,
       notes, diagnosis, treatment_plan, next_visit_date
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        uuidv4(),
        auth.user.userId,
        validated.doctorName || null,
        validated.specialty || null,
        validated.visitDate,
        validated.visitType || null,
        validated.notes || null,
        validated.diagnosis || null,
        validated.treatmentPlan || null,
        validated.nextVisitDate || null,
      ]
    )

    return NextResponse.json({ message: "Doctor visit logged successfully" })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
    }

    console.error("Log doctor visit error:", error)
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
        id, doctor_name, specialty, visit_date, visit_type,
        notes, diagnosis, treatment_plan, next_visit_date,
        created_at, updated_at
       FROM doctor_visits
       WHERE user_id = $1
       ORDER BY visit_date DESC`,
      [auth.user.userId]
    )

    const visits = result.rows.map((row: any) => ({
      id: row.id,
      doctorName: row.doctor_name,
      specialty: row.specialty,
      visitDate: row.visit_date,
      visitType: row.visit_type,
      notes: row.notes,
      diagnosis: row.diagnosis,
      treatmentPlan: row.treatment_plan,
      nextVisitDate: row.next_visit_date,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }))

    return NextResponse.json({ visits })
  } catch (error) {
    console.error("Get doctor visits error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
