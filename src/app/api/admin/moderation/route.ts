import { NextRequest, NextResponse } from "next/server"
import { requireRole } from "@/lib/middleware/auth"
import { query } from "@/lib/db"

export async function GET(request: NextRequest) {
  const auth = await requireRole(request, ["admin", "moderator"])

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status") || "pending"

    const result = await query(
      `SELECT 
        mq.id, mq.content_type, mq.content_id, mq.reason, mq.status,
        mq.created_at, mq.reviewed_at,
        u.email as reported_by_email
       FROM moderation_queue mq
       LEFT JOIN users u ON mq.reported_by = u.id
       WHERE mq.status = $1
       ORDER BY mq.created_at DESC
       LIMIT 50`,
      [status]
    )

    const items = result.rows.map((row: any) => ({
      id: row.id,
      contentType: row.content_type,
      contentId: row.content_id,
      reason: row.reason,
      status: row.status,
      reportedBy: row.reported_by_email,
      createdAt: row.created_at,
      reviewedAt: row.reviewed_at,
    }))

    return NextResponse.json({ items })
  } catch (error) {
    console.error("Get moderation queue error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireRole(request, ["admin", "moderator"])

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const body = await request.json()
    const { itemId, action, reason } = body // action: 'approve', 'remove'

    if (!itemId || !action) {
      return NextResponse.json({ error: "Item ID and action required" }, { status: 400 })
    }

    // Get moderation item
    const itemResult = await query(
      "SELECT content_type, content_id FROM moderation_queue WHERE id = $1",
      [itemId]
    )

    if (itemResult.rows.length === 0) {
      return NextResponse.json({ error: "Moderation item not found" }, { status: 404 })
    }

    const item = itemResult.rows[0]

    // Update moderation queue
    await query(
      `UPDATE moderation_queue 
       SET status = $1, reviewed_by = $2, reviewed_at = CURRENT_TIMESTAMP
       WHERE id = $3`,
      [action === "approve" ? "approved" : "removed", auth.user.userId, itemId]
    )

    // Update the actual content
    if (action === "remove") {
      if (item.content_type === "post") {
        await query(
          `UPDATE community_posts 
           SET is_removed = true, removal_reason = $1
           WHERE id = $2`,
          [reason || "Removed by moderator", item.content_id]
        )
      } else if (item.content_type === "comment") {
        await query(
          `UPDATE post_comments 
           SET is_removed = true
           WHERE id = $1`,
          [item.content_id]
        )
      }
    }

    // Log admin action
    await query(
      `INSERT INTO admin_actions (id, admin_id, action_type, target_type, target_id, details)
       VALUES (gen_random_uuid(), $1, $2, $3, $4, $5)`,
      [
        auth.user.userId,
        "content_moderation",
        item.content_type,
        item.content_id,
        JSON.stringify({ action, reason }),
      ]
    )

    return NextResponse.json({ message: "Moderation action completed" })
  } catch (error) {
    console.error("Moderation action error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
