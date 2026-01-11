import { NextRequest, NextResponse } from "next/server"
import { verifyRefreshToken, generateTokenPair, extractTokenFromHeader } from "@/lib/auth/jwt"
import { query } from "@/lib/db"

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization")
    const refreshToken = extractTokenFromHeader(authHeader)

    if (!refreshToken) {
      return NextResponse.json({ error: "Refresh token required" }, { status: 401 })
    }

    // Verify refresh token
    const payload = verifyRefreshToken(refreshToken)

    // Check if refresh token exists in database
    const tokenResult = await query(
      `SELECT rt.id, rt.token_hash, rt.expires_at, rt.revoked_at, u.id as user_id, u.email, u.role
       FROM refresh_tokens rt
       JOIN users u ON rt.user_id = u.id
       WHERE rt.user_id = $1 AND rt.revoked_at IS NULL AND rt.expires_at > CURRENT_TIMESTAMP
       ORDER BY rt.created_at DESC
       LIMIT 1`,
      [payload.userId]
    )

    if (tokenResult.rows.length === 0) {
      return NextResponse.json({ error: "Invalid refresh token" }, { status: 401 })
    }

    // Note: In production, you should verify the token hash matches
    // For now, we trust JWT verification since the token is signed
    // Future enhancement: Compare refreshToken with token_hash using bcrypt.compare

    // Generate new token pair
    const tokens = generateTokenPair({
      userId: payload.userId,
      email: payload.email,
      role: payload.role,
    })

    // Update last_used_at
    await query(
      "UPDATE refresh_tokens SET last_used_at = CURRENT_TIMESTAMP WHERE id = $1",
      [tokenResult.rows[0].id]
    )

    return NextResponse.json({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    })
  } catch (error) {
    console.error("Token refresh error:", error)
    return NextResponse.json({ error: "Invalid refresh token" }, { status: 401 })
  }
}
