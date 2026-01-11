import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/middleware/auth"
import { query } from "@/lib/db"
import { v4 as uuidv4 } from "uuid"
import { z } from "zod"

const contactSchema = z.object({
  name: z.string().min(1, "Name is required"),
  phone: z.string().min(1, "Phone is required"),
  email: z.string().email().optional(),
  relationship: z.string().optional(),
  isPrimary: z.boolean().optional(),
  canReceiveSos: z.boolean().optional(),
})

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const body = await request.json()
    const validated = contactSchema.parse(body)

    // If this is set as primary, unset other primary contacts
    if (validated.isPrimary) {
      await query(
        "UPDATE emergency_contacts SET is_primary = false WHERE user_id = $1",
        [auth.user.userId]
      )
    }

    await query(
      `INSERT INTO emergency_contacts (
       id, user_id, name, phone, email, relationship,
       is_primary, can_receive_sos
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        uuidv4(),
        auth.user.userId,
        validated.name,
        validated.phone,
        validated.email || null,
        validated.relationship || null,
        validated.isPrimary || false,
        validated.canReceiveSos !== undefined ? validated.canReceiveSos : true,
      ]
    )

    return NextResponse.json({ message: "Emergency contact added successfully" })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
    }

    console.error("Add emergency contact error:", error)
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
        id, name, phone, email, relationship,
        is_primary, can_receive_sos, created_at, updated_at
       FROM emergency_contacts
       WHERE user_id = $1
       ORDER BY is_primary DESC, name ASC`,
      [auth.user.userId]
    )

    const contacts = result.rows.map((row: any) => ({
      id: row.id,
      name: row.name,
      phone: row.phone,
      email: row.email,
      relationship: row.relationship,
      isPrimary: row.is_primary,
      canReceiveSos: row.can_receive_sos,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }))

    return NextResponse.json({ contacts })
  } catch (error) {
    console.error("Get emergency contacts error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "Contact ID required" }, { status: 400 })
    }

    await query("DELETE FROM emergency_contacts WHERE id = $1 AND user_id = $2", [
      id,
      auth.user.userId,
    ])

    return NextResponse.json({ message: "Emergency contact deleted successfully" })
  } catch (error) {
    console.error("Delete emergency contact error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
