import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/middleware/auth"
import { query } from "@/lib/db"
import { v4 as uuidv4 } from "uuid"
import { z } from "zod"

const medicationSchema = z.object({
  name: z.string().min(1, "Medication name is required"),
  dosage: z.string().optional(),
  frequency: z.enum(["daily", "twice_daily", "three_times_daily", "weekly", "as_needed"]).optional(),
  timeOfDay: z.array(z.string()).optional(), // Array of time strings like "08:00"
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  isActive: z.boolean().optional(),
  notes: z.string().optional(),
})

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const body = await request.json()
    const validated = medicationSchema.parse(body)

    await query(
      `INSERT INTO medications (
       id, user_id, name, dosage, frequency, time_of_day,
       start_date, end_date, is_active, notes
       ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
      [
        uuidv4(),
        auth.user.userId,
        validated.name,
        validated.dosage || null,
        validated.frequency || null,
        validated.timeOfDay || null,
        validated.startDate || null,
        validated.endDate || null,
        validated.isActive !== undefined ? validated.isActive : true,
        validated.notes || null,
      ]
    )

    return NextResponse.json({ message: "Medication added successfully" })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
    }

    console.error("Add medication error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const { searchParams } = new URL(request.url)
    const activeOnly = searchParams.get("activeOnly") === "true"

    let queryText = `SELECT 
      id, name, dosage, frequency, time_of_day, start_date, end_date,
      is_active, notes, created_at, updated_at
     FROM medications
     WHERE user_id = $1`

    const params: any[] = [auth.user.userId]

    if (activeOnly) {
      queryText += " AND is_active = true"
    }

    queryText += " ORDER BY created_at DESC"

    const result = await query(queryText, params)

    const medications = result.rows.map((row: any) => ({
      id: row.id,
      name: row.name,
      dosage: row.dosage,
      frequency: row.frequency,
      timeOfDay: row.time_of_day || [],
      startDate: row.start_date,
      endDate: row.end_date,
      isActive: row.is_active,
      notes: row.notes,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }))

    return NextResponse.json({ medications })
  } catch (error) {
    console.error("Get medications error:", error)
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
    const { id, ...updates } = body

    if (!id) {
      return NextResponse.json({ error: "Medication ID required" }, { status: 400 })
    }

    const updatesList: string[] = []
    const values: any[] = []
    let paramCount = 1

    if (updates.name !== undefined) {
      updatesList.push(`name = $${paramCount++}`)
      values.push(updates.name)
    }
    if (updates.dosage !== undefined) {
      updatesList.push(`dosage = $${paramCount++}`)
      values.push(updates.dosage)
    }
    if (updates.frequency !== undefined) {
      updatesList.push(`frequency = $${paramCount++}`)
      values.push(updates.frequency)
    }
    if (updates.timeOfDay !== undefined) {
      updatesList.push(`time_of_day = $${paramCount++}`)
      values.push(updates.timeOfDay)
    }
    if (updates.startDate !== undefined) {
      updatesList.push(`start_date = $${paramCount++}`)
      values.push(updates.startDate)
    }
    if (updates.endDate !== undefined) {
      updatesList.push(`end_date = $${paramCount++}`)
      values.push(updates.endDate)
    }
    if (updates.isActive !== undefined) {
      updatesList.push(`is_active = $${paramCount++}`)
      values.push(updates.isActive)
    }
    if (updates.notes !== undefined) {
      updatesList.push(`notes = $${paramCount++}`)
      values.push(updates.notes)
    }

    if (updatesList.length === 0) {
      return NextResponse.json({ error: "No fields to update" }, { status: 400 })
    }

    values.push(id, auth.user.userId)

    await query(
      `UPDATE medications SET ${updatesList.join(", ")}, updated_at = CURRENT_TIMESTAMP
       WHERE id = $${paramCount} AND user_id = $${paramCount + 1}`,
      values
    )

    return NextResponse.json({ message: "Medication updated successfully" })
  } catch (error) {
    console.error("Update medication error:", error)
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
      return NextResponse.json({ error: "Medication ID required" }, { status: 400 })
    }

    await query("DELETE FROM medications WHERE id = $1 AND user_id = $2", [
      id,
      auth.user.userId,
    ])

    return NextResponse.json({ message: "Medication deleted successfully" })
  } catch (error) {
    console.error("Delete medication error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
