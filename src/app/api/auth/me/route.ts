import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/middleware/auth"
import { query } from "@/lib/db"

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    // Get user with health profile
    const result = await query(
      `SELECT 
        u.id, u.email, u.phone, u.name, u.role, u.life_stage, u.is_anonymous,
        u.is_email_verified, u.is_phone_verified, u.created_at,
        hp.id as health_profile_id, hp.age, hp.height, hp.weight,
        hp.cycle_length, hp.period_length, hp.last_period_start,
        hp.conditions, hp.medications
       FROM users u
       LEFT JOIN health_profiles hp ON u.id = hp.user_id
       WHERE u.id = $1`,
      [auth.user.userId]
    )

    if (result.rows.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const user = result.rows[0]

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        phone: user.phone,
        name: user.name,
        role: user.role,
        lifeStage: user.life_stage,
        isAnonymous: user.is_anonymous,
        isEmailVerified: user.is_email_verified,
        isPhoneVerified: user.is_phone_verified,
        createdAt: user.created_at,
        healthProfile: user.health_profile_id
          ? {
              id: user.health_profile_id,
              age: user.age,
              height: user.height,
              weight: user.weight,
              cycleLength: user.cycle_length,
              periodLength: user.period_length,
              lastPeriodStart: user.last_period_start,
              conditions: user.conditions || [],
              medications: user.medications || [],
            }
          : null,
      },
    })
  } catch (error) {
    console.error("Get user error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
