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
    const limit = parseInt(searchParams.get("limit") || "50")
    const offset = parseInt(searchParams.get("offset") || "0")
    const search = searchParams.get("search")

    let queryText = `SELECT 
      u.id, u.email, u.name, u.role, u.life_stage, u.is_anonymous,
      u.is_email_verified, u.created_at, u.last_login_at,
      COUNT(DISTINCT cl.id) as cycle_logs_count,
      COUNT(DISTINCT p.id) as posts_count
     FROM users u
     LEFT JOIN cycle_logs cl ON u.id = cl.user_id
     LEFT JOIN community_posts p ON u.id = p.user_id
     WHERE 1=1`

    const params: any[] = []

    if (search) {
      queryText += " AND (u.email ILIKE $1 OR u.name ILIKE $1)"
      params.push(`%${search}%`)
    }

    queryText += " GROUP BY u.id ORDER BY u.created_at DESC LIMIT $" + (params.length + 1) + " OFFSET $" + (params.length + 2)
    params.push(limit, offset)

    const result = await query(queryText, params)

    const users = result.rows.map((row: any) => ({
      id: row.id,
      email: row.email,
      name: row.name,
      role: row.role,
      lifeStage: row.life_stage,
      isAnonymous: row.is_anonymous,
      isEmailVerified: row.is_email_verified,
      createdAt: row.created_at,
      lastLoginAt: row.last_login_at,
      stats: {
        cycleLogsCount: parseInt(row.cycle_logs_count) || 0,
        postsCount: parseInt(row.posts_count) || 0,
      },
    }))

    return NextResponse.json({ users })
  } catch (error) {
    console.error("Get users error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
