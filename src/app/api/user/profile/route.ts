import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/middleware/auth"
import { query } from "@/lib/db"
import { z } from "zod"

const updateProfileSchema = z.object({
  name: z.string().optional(),
  lifeStage: z
    .enum(["teen", "adult", "pcos", "postpartum", "fitness", "menopause"])
    .optional(),
  isAnonymous: z.boolean().optional(),
})

export async function PATCH(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const body = await request.json()
    const validated = updateProfileSchema.parse(body)

    const updates: string[] = []
    const values: any[] = []
    let paramCount = 1

    if (validated.name !== undefined) {
      updates.push(`name = $${paramCount++}`)
      values.push(validated.name)
    }

    if (validated.lifeStage !== undefined) {
      updates.push(`life_stage = $${paramCount++}`)
      values.push(validated.lifeStage)
    }

    if (validated.isAnonymous !== undefined) {
      updates.push(`is_anonymous = $${paramCount++}`)
      values.push(validated.isAnonymous)
    }

    if (updates.length === 0) {
      return NextResponse.json({ error: "No fields to update" }, { status: 400 })
    }

    values.push(auth.user.userId)

    await query(
      `UPDATE users SET ${updates.join(", ")}, updated_at = CURRENT_TIMESTAMP WHERE id = $${paramCount}`,
      values
    )

    return NextResponse.json({ message: "Profile updated successfully" })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
    }

    console.error("Update profile error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
