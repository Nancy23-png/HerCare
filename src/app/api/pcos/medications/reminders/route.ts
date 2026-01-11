import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/middleware/auth"
import { query } from "@/lib/db"

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const tomorrow = new Date(today)
    tomorrow.setDate(tomorrow.getDate() + 1)

    // Get active medications with their scheduled times
    const medicationsResult = await query(
      `SELECT 
        m.id, m.name, m.dosage, m.frequency, m.time_of_day,
        COUNT(mr.id) FILTER (WHERE mr.taken_at IS NOT NULL AND DATE(mr.scheduled_time) = CURRENT_DATE) as taken_today,
        COUNT(mr.id) FILTER (WHERE DATE(mr.scheduled_time) = CURRENT_DATE) as scheduled_today
       FROM medications m
       LEFT JOIN medication_records mr ON m.id = mr.medication_id
       WHERE m.user_id = $1 AND m.is_active = true
       GROUP BY m.id, m.name, m.dosage, m.frequency, m.time_of_day
       ORDER BY m.name`,
      [auth.user.userId]
    )

    const reminders: any[] = []

    for (const med of medicationsResult.rows) {
      const timeOfDay = med.time_of_day || []
      const scheduledToday = parseInt(med.scheduled_today) || 0
      const takenToday = parseInt(med.taken_today) || 0

      // Generate reminders for each scheduled time
      for (const timeStr of timeOfDay) {
        const [hours, minutes] = timeStr.split(":").map(Number)
        const reminderTime = new Date()
        reminderTime.setHours(hours, minutes, 0, 0)

        const now = new Date()
        const isPast = reminderTime < now
        const isToday = reminderTime.toDateString() === now.toDateString()

        reminders.push({
          medicationId: med.id,
          medicationName: med.name,
          dosage: med.dosage,
          scheduledTime: reminderTime.toISOString(),
          isPast: isPast && isToday,
          isUpcoming: !isPast && isToday,
          taken: false, // Would need to check medication_records
        })
      }
    }

    // Sort by time
    reminders.sort((a, b) => 
      new Date(a.scheduledTime).getTime() - new Date(b.scheduledTime).getTime()
    )

    return NextResponse.json({ reminders })
  } catch (error) {
    console.error("Get medication reminders error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const body = await request.json()
    const { medicationId, scheduledTime, taken } = body

    if (!medicationId || !scheduledTime) {
      return NextResponse.json(
        { error: "Medication ID and scheduled time required" },
        { status: 400 }
      )
    }

    // Create or update medication record
    const scheduled = new Date(scheduledTime)
    const takenAt = taken ? new Date() : null

    // Check if record exists
    const existingResult = await query(
      `SELECT id FROM medication_records 
       WHERE medication_id = $1 AND scheduled_time = $2 AND user_id = $3`,
      [medicationId, scheduled, auth.user.userId]
    )

    if (existingResult.rows.length > 0) {
      await query(
        `UPDATE medication_records 
         SET taken_at = $1, skipped = $2
         WHERE id = $3`,
        [takenAt, !taken, existingResult.rows[0].id]
      )
    } else {
      const { v4: uuidv4 } = await import("uuid")
      await query(
        `INSERT INTO medication_records (id, medication_id, user_id, scheduled_time, taken_at, skipped)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [uuidv4(), medicationId, auth.user.userId, scheduled, takenAt, !taken]
      )
    }

    return NextResponse.json({ message: "Medication reminder updated" })
  } catch (error) {
    console.error("Update medication reminder error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
