import { NextRequest, NextResponse } from "next/server"
import { verifyOTP } from "@/lib/auth/otp"
import { query } from "@/lib/db"
import { generateTokenPair } from "@/lib/auth/jwt"
import { z } from "zod"

const verifyOTPSchema = z.object({
  code: z.string().length(6, "OTP must be 6 digits"),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  type: z.enum(["email_verification", "phone_verification", "login", "password_reset"]),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = verifyOTPSchema.parse(body)

    if (!validated.email && !validated.phone) {
      return NextResponse.json(
        { error: "Email or phone is required" },
        { status: 400 }
      )
    }

    const verification = await verifyOTP(
      validated.code,
      validated.email || null,
      validated.phone || null,
      validated.type
    )

    if (!verification.valid) {
      return NextResponse.json({ error: "Invalid or expired OTP" }, { status: 400 })
    }

    // Get user details
    const userResult = await query(
      "SELECT id, email, role FROM users WHERE id = $1",
      [verification.userId]
    )

    if (userResult.rows.length === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    const user = userResult.rows[0]

    // Update verification status if applicable
    if (validated.type === "email_verification" && validated.email) {
      await query("UPDATE users SET is_email_verified = true WHERE email = $1", [
        validated.email,
      ])
    } else if (validated.type === "phone_verification" && validated.phone) {
      await query("UPDATE users SET is_phone_verified = true WHERE phone = $1", [
        validated.phone,
      ])
    }

    // Generate tokens for login or email_verification (after signup)
    if (validated.type === "login" || validated.type === "email_verification") {
      const tokens = generateTokenPair({
        userId: user.id,
        email: user.email,
        role: user.role,
      })

      // Store refresh token
      const bcrypt = await import("bcryptjs")
      const refreshTokenHash = await bcrypt.hash(tokens.refreshToken, 10)

      const expiresAt = new Date()
      expiresAt.setDate(expiresAt.getDate() + 7) // 7 days

      await query(
        `INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at)
         VALUES (gen_random_uuid(), $1, $2, $3)`,
        [user.id, refreshTokenHash, expiresAt]
      )

      // Update last login
      await query("UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = $1", [
        user.id,
      ])

      return NextResponse.json({
        message: "OTP verified successfully",
        verified: true,
        userId: verification.userId,
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
        },
      })
    }

    return NextResponse.json({
      message: "OTP verified successfully",
      verified: true,
      userId: verification.userId,
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
    }

    console.error("OTP verification error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
