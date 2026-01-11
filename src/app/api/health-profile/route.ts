import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/middleware/auth"
import { query } from "@/lib/db"
import { encrypt } from "@/lib/encryption"
import { v4 as uuidv4 } from "uuid"
import { z } from "zod"

const healthProfileSchema = z.object({
  age: z.number().min(0).max(150).optional(),
  height: z.number().min(0).optional(), // in cm
  weight: z.number().min(0).optional(), // in kg
  cycleLength: z.number().min(0).max(60).optional(),
  periodLength: z.number().min(0).max(15).optional(),
  lastPeriodStart: z.string().optional(),
  conditions: z.array(z.string()).optional(),
  medications: z.array(z.string()).optional(),
  emergencyContactName: z.string().optional(),
  emergencyContactPhone: z.string().optional(),
  emergencyContactRelationship: z.string().optional(),
  emergencyMedicalInfo: z.string().optional(), // Will be encrypted
})

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const body = await request.json()
    const validated = healthProfileSchema.parse(body)

    // Check if health profile already exists
    const existing = await query("SELECT id FROM health_profiles WHERE user_id = $1", [
      auth.user.userId,
    ])

    let emergencyMedicalInfoEncrypted = null
    if (validated.emergencyMedicalInfo) {
      emergencyMedicalInfoEncrypted = encrypt(validated.emergencyMedicalInfo)
    }

    if (existing.rows.length > 0) {
      // Update existing profile
      await query(
        `UPDATE health_profiles SET
         age = $1, height = $2, weight = $3, cycle_length = $4, period_length = $5,
         last_period_start = $6, conditions = $7, medications = $8,
         emergency_contact_name = $9, emergency_contact_phone = $10,
         emergency_contact_relationship = $11, emergency_medical_info_encrypted = $12,
         updated_at = CURRENT_TIMESTAMP
         WHERE user_id = $13`,
        [
          validated.age || null,
          validated.height || null,
          validated.weight || null,
          validated.cycleLength || null,
          validated.periodLength || null,
          validated.lastPeriodStart || null,
          validated.conditions || null,
          validated.medications || null,
          validated.emergencyContactName || null,
          validated.emergencyContactPhone || null,
          validated.emergencyContactRelationship || null,
          emergencyMedicalInfoEncrypted,
          auth.user.userId,
        ]
      )
    } else {
      // Create new profile
      await query(
        `INSERT INTO health_profiles (
         id, user_id, age, height, weight, cycle_length, period_length,
         last_period_start, conditions, medications,
         emergency_contact_name, emergency_contact_phone,
         emergency_contact_relationship, emergency_medical_info_encrypted
         ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
        [
          uuidv4(),
          auth.user.userId,
          validated.age || null,
          validated.height || null,
          validated.weight || null,
          validated.cycleLength || null,
          validated.periodLength || null,
          validated.lastPeriodStart || null,
          validated.conditions || null,
          validated.medications || null,
          validated.emergencyContactName || null,
          validated.emergencyContactPhone || null,
          validated.emergencyContactRelationship || null,
          emergencyMedicalInfoEncrypted,
        ]
      )
    }

    return NextResponse.json({ message: "Health profile saved successfully" })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
    }

    console.error("Health profile error:", error)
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
      "SELECT * FROM health_profiles WHERE user_id = $1",
      [auth.user.userId]
    )

    if (result.rows.length === 0) {
      return NextResponse.json({ healthProfile: null })
    }

    const profile = result.rows[0]

    return NextResponse.json({
      healthProfile: {
        id: profile.id,
        age: profile.age,
        height: profile.height,
        weight: profile.weight,
        cycleLength: profile.cycle_length,
        periodLength: profile.period_length,
        lastPeriodStart: profile.last_period_start,
        conditions: profile.conditions || [],
        medications: profile.medications || [],
        emergencyContactName: profile.emergency_contact_name,
        emergencyContactPhone: profile.emergency_contact_phone,
        emergencyContactRelationship: profile.emergency_contact_relationship,
        // Note: emergencyMedicalInfo is not returned for security
      },
    })
  } catch (error) {
    console.error("Get health profile error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
