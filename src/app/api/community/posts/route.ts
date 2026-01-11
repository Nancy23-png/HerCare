import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/middleware/auth"
import { query } from "@/lib/db"
import { v4 as uuidv4 } from "uuid"
import { z } from "zod"

const postSchema = z.object({
  title: z.string().min(1, "Title is required").max(255, "Title too long"),
  content: z.string().min(1, "Content is required"),
  category: z
    .enum([
      "cycle",
      "pcos",
      "mental_health",
      "fitness",
      "postpartum",
      "general",
      "support",
    ])
    .optional(),
  tags: z.array(z.string()).optional(),
  isAnonymous: z.boolean().optional(),
})

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const body = await request.json()
    const validated = postSchema.parse(body)

    const isAnonymous = validated.isAnonymous || false

    await query(
      `INSERT INTO community_posts (
       id, user_id, is_anonymous, title, content, category, tags
       ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        uuidv4(),
        isAnonymous ? null : auth.user.userId,
        isAnonymous,
        validated.title,
        validated.content,
        validated.category || null,
        validated.tags || null,
      ]
    )

    return NextResponse.json({ message: "Post created successfully" })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
    }

    console.error("Create post error:", error)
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
    const category = searchParams.get("category")
    const limit = parseInt(searchParams.get("limit") || "20")
    const offset = parseInt(searchParams.get("offset") || "0")

    let queryText = `SELECT 
      p.id, p.title, p.content, p.category, p.tags,
      p.upvotes, p.downvotes, p.comment_count, p.view_count,
      p.is_anonymous, p.created_at, p.updated_at,
      CASE WHEN p.is_anonymous THEN 'Anonymous' ELSE u.name END as author_name
     FROM community_posts p
     LEFT JOIN users u ON p.user_id = u.id
     WHERE p.is_approved = true AND p.is_removed = false`

    const params: any[] = []

    if (category) {
      queryText += " AND p.category = $" + (params.length + 1)
      params.push(category)
    }

    queryText += " ORDER BY p.created_at DESC LIMIT $" + (params.length + 1) + " OFFSET $" + (params.length + 2)
    params.push(limit, offset)

    const result = await query(queryText, params)

    const posts = result.rows.map((row: any) => ({
      id: row.id,
      title: row.title,
      content: row.content,
      category: row.category,
      tags: row.tags || [],
      upvotes: row.upvotes,
      downvotes: row.downvotes,
      commentCount: row.comment_count,
      viewCount: row.view_count,
      isAnonymous: row.is_anonymous,
      authorName: row.author_name,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }))

    return NextResponse.json({ posts })
  } catch (error) {
    console.error("Get posts error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
