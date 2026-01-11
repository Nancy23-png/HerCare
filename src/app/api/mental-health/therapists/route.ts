import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/middleware/auth"
import { query } from "@/lib/db"
import { v4 as uuidv4 } from "uuid"
import { z } from "zod"

const therapistSchema = z.object({
  name: z.string().min(1, "Name is required"),
  type: z.enum(["therapist", "counselor", "support_group", "helpline", "other"]).optional(),
  phone: z.string().optional(),
  email: z.string().email().optional(),
  specializations: z.array(z.string()).optional(),
  notes: z.string().optional(),
  isFavorite: z.boolean().optional(),
})

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const body = await request.json()
    const validated = therapistSchema.parse(body)

    await query(
      `INSERT INTO therapist_contacts (
       id, user_id, name, type, phone, email, specializations, notes, is_favorite
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        uuidv4(),
        auth.user.userId,
        validated.name,
        validated.type || null,
        validated.phone || null,
        validated.email || null,
        validated.specializations || null,
        validated.notes || null,
        validated.isFavorite || false,
      ]
    )

    return NextResponse.json({ message: "Therapist contact added successfully" })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
    }

    console.error("Add therapist error:", error)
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
        id, name, type, phone, email, specializations, notes,
        is_verified, is_favorite, created_at, updated_at
       FROM therapist_contacts
       WHERE user_id = $1
       ORDER BY is_favorite DESC, name ASC`,
      [auth.user.userId]
    )

    const therapists = result.rows.map((row: any) => ({
      id: row.id,
      name: row.name,
      type: row.type,
      phone: row.phone,
      email: row.email,
      specializations: row.specializations || [],
      notes: row.notes,
      isVerified: row.is_verified,
      isFavorite: row.is_favorite,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }))

    return NextResponse.json({ therapists })
  } catch (error) {
    console.error("Get therapists error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
