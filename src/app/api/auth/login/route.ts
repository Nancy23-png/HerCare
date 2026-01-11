import { NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/db"
import { verifyPassword } from "@/lib/auth/password"
import { generateTokenPair } from "@/lib/auth/jwt"
import { createOTP, verifyOTP } from "@/lib/auth/otp"
import { z } from "zod"

const loginSchema = z.object({
  email: z.string().email("Invalid email address").optional(),
  phone: z.string().optional(),
  password: z.string().optional(),
  otp: z.string().optional(),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = loginSchema.parse(body)

    if (!validated.email && !validated.phone) {
      return NextResponse.json(
        { error: "Email or phone is required" },
        { status: 400 }
      )
    }

    // Find user
    const userResult = await query(
      "SELECT id, email, phone, password_hash, role, is_email_verified, is_phone_verified FROM users WHERE email = $1 OR phone = $2",
      [validated.email || null, validated.phone || null]
    )

    if (userResult.rows.length === 0) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 })
    }

    const user = userResult.rows[0]

    // If OTP provided, verify it
    if (validated.otp) {
      const otpVerification = await verifyOTP(
        validated.otp,
        validated.email || null,
        validated.phone || null,
        "login"
      )

      if (!otpVerification.valid) {
        return NextResponse.json({ error: "Invalid OTP" }, { status: 401 })
      }
    } else if (validated.password) {
      // Verify password
      if (!user.password_hash) {
        return NextResponse.json(
          { error: "Password not set. Please use OTP login." },
          { status: 401 }
        )
      }

      const isValid = await verifyPassword(validated.password, user.password_hash)
      if (!isValid) {
        return NextResponse.json({ error: "Invalid credentials" }, { status: 401 })
      }
    } else {
      // No password or OTP - send OTP
      const otp = await createOTP(
        user.id,
        validated.email || null,
        validated.phone || null,
        "login"
      )

      // Send OTP via email if email provided
      if (validated.email) {
        const { sendOTPEmail } = await import("@/lib/email")
        await sendOTPEmail(validated.email, otp, "login")
      }
      // TODO: Send OTP via SMS if phone provided

      return NextResponse.json({
        message: "OTP sent",
        otpSent: true,
        // In development, return OTP for testing
        ...(process.env.NODE_ENV === "development" && { otp }),
      })
    }

    // Update last login
    await query("UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = $1", [
      user.id,
    ])

    // Generate tokens
    const tokens = generateTokenPair({
      userId: user.id,
      email: user.email,
      role: user.role,
    })

    // Store refresh token (hash it before storing)
    const bcrypt = await import("bcryptjs")
    const refreshTokenHash = await bcrypt.hash(tokens.refreshToken, 10)

    const expiresAt = new Date()
    expiresAt.setDate(expiresAt.getDate() + 7) // 7 days

    await query(
      `INSERT INTO refresh_tokens (id, user_id, token_hash, expires_at)
       VALUES (gen_random_uuid(), $1, $2, $3)`,
      [user.id, refreshTokenHash, expiresAt]
    )

    return NextResponse.json({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
      },
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
    }

    console.error("Login error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
