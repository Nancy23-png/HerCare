import { NextRequest, NextResponse } from "next/server"
import { verifyAccessToken, extractTokenFromHeader } from "@/lib/auth/jwt"
import { query } from "@/lib/db"

export interface AuthenticatedRequest extends NextRequest {
  user?: {
    userId: string
    email: string
    role: string
  }
}

/**
 * Middleware to authenticate requests
 */
export async function authenticate(
  request: NextRequest
): Promise<{ user: { userId: string; email: string; role: string } } | null> {
  const authHeader = request.headers.get("authorization")
  const token = extractTokenFromHeader(authHeader)

  if (!token) {
    return null
  }

  try {
    const payload = verifyAccessToken(token)

    // Verify user still exists and is active
    const result = await query("SELECT id, email, role FROM users WHERE id = $1", [
      payload.userId,
    ])

    if (result.rows.length === 0) {
      return null
    }

    return {
      user: {
        userId: payload.userId,
        email: payload.email,
        role: payload.role,
      },
    }
  } catch (error) {
    return null
  }
}

/**
 * Require authentication middleware
 */
export async function requireAuth(
  request: NextRequest
): Promise<NextResponse | { user: { userId: string; email: string; role: string } }> {
  const auth = await authenticate(request)

  if (!auth) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  return auth
}

/**
 * Require specific role middleware
 */
export async function requireRole(
  request: NextRequest,
  allowedRoles: string[]
): Promise<NextResponse | { user: { userId: string; email: string; role: string } }> {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  if (!allowedRoles.includes(auth.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  return auth
}
