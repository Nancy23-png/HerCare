import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/middleware/auth"
import { query } from "@/lib/db"
import { v4 as uuidv4 } from "uuid"
import { z } from "zod"

const chatMessageSchema = z.object({
  conversationId: z.string().uuid().optional(),
  message: z.string().min(1, "Message is required"),
})

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const body = await request.json()
    const validated = chatMessageSchema.parse(body)

    let conversationId = validated.conversationId

    // Create conversation if it doesn't exist
    if (!conversationId) {
      const convResult = await query(
        `INSERT INTO ai_conversations (id, user_id, title)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [uuidv4(), auth.user.userId, validated.message.substring(0, 50)]
      )
      conversationId = convResult.rows[0].id
    }

    // Save user message
    await query(
      `INSERT INTO ai_messages (id, conversation_id, role, content)
       VALUES ($1, $2, 'user', $3)`,
      [uuidv4(), conversationId, validated.message]
    )

    // TODO: Integrate with actual AI service (OpenAI, Anthropic, etc.)
    // For now, return a placeholder response
    const aiResponse = `I understand you're asking about "${validated.message}". 

As your AI health assistant, I can provide general wellness guidance, but I cannot:
- Diagnose medical conditions
- Prescribe medications
- Replace professional medical advice

For medical concerns, please consult with a healthcare provider. I'm here to support your wellness journey with evidence-based information.

How can I help you today?`

    // Save AI response
    await query(
      `INSERT INTO ai_messages (id, conversation_id, role, content, is_doctor_verified)
       VALUES ($1, $2, 'assistant', $3, false)`,
      [uuidv4(), conversationId, aiResponse]
    )

    // Check for doctor-verified answers
    const verifiedAnswerResult = await query(
      `SELECT answer, verified_by
       FROM doctor_verified_answers
       WHERE question ILIKE $1 AND is_active = true
       LIMIT 1`,
      [`%${validated.message}%`]
    )

    let verifiedAnswer = null
    if (verifiedAnswerResult.rows.length > 0) {
      verifiedAnswer = {
        answer: verifiedAnswerResult.rows[0].answer,
        verifiedBy: verifiedAnswerResult.rows[0].verified_by,
      }
    }

    return NextResponse.json({
      conversationId,
      response: aiResponse,
      verifiedAnswer,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
    }

    console.error("AI chat error:", error)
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
    const conversationId = searchParams.get("conversationId")

    if (conversationId) {
      // Get messages for specific conversation
      const messagesResult = await query(
        `SELECT id, role, content, is_doctor_verified, created_at
         FROM ai_messages
         WHERE conversation_id = $1
         ORDER BY created_at ASC`,
        [conversationId]
      )

      const messages = messagesResult.rows.map((row: any) => ({
        id: row.id,
        role: row.role,
        content: row.content,
        isDoctorVerified: row.is_doctor_verified,
        createdAt: row.created_at,
      }))

      return NextResponse.json({ messages })
    } else {
      // Get all conversations for user
      const conversationsResult = await query(
        `SELECT id, title, created_at, updated_at
         FROM ai_conversations
         WHERE user_id = $1
         ORDER BY updated_at DESC`,
        [auth.user.userId]
      )

      const conversations = conversationsResult.rows.map((row: any) => ({
        id: row.id,
        title: row.title,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      }))

      return NextResponse.json({ conversations })
    }
  } catch (error) {
    console.error("Get AI chat error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
