import { NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/db"
import { hashPassword } from "@/lib/auth/password"
import { createOTP } from "@/lib/auth/otp"
import { v4 as uuidv4 } from "uuid"
import { z } from "zod"

const signupSchema = z.object({
  email: z.string().email("Invalid email address"),
  phone: z.string().optional(),
  password: z.string().min(8, "Password must be at least 8 characters").optional(),
  name: z.string().optional(),
  isAnonymous: z.boolean().default(false),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const validated = signupSchema.parse(body)

    // Check if user already exists
    const existingUser = await query(
      "SELECT id FROM users WHERE email = $1 OR phone = $2",
      [validated.email, validated.phone || null]
    )

    if (existingUser.rows.length > 0) {
      return NextResponse.json(
        { error: "User with this email or phone already exists" },
        { status: 409 }
      )
    }

    // Hash password if provided
    const passwordHash = validated.password ? await hashPassword(validated.password) : null

    // Create user
    const userId = uuidv4()
    await query(
      `INSERT INTO users (id, email, phone, name, password_hash, is_anonymous)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        userId,
        validated.email,
        validated.phone || null,
        validated.name || null,
        passwordHash,
        validated.isAnonymous,
      ]
    )

    // Generate OTP for email verification
    const otp = await createOTP(userId, validated.email, null, "email_verification")

    // Send OTP via email (don't fail signup if email fails)
    try {
      const { sendOTPEmail } = await import("@/lib/email")
      const emailSent = await sendOTPEmail(validated.email, otp, "email_verification")
      if (!emailSent) {
        console.warn("⚠️  Failed to send OTP email, but user was created")
      }
    } catch (emailError) {
      console.error("❌ Error sending OTP email:", emailError)
      // Don't fail signup if email fails - user can request OTP again
    }

    return NextResponse.json(
      {
        message: "User created successfully. Please verify your email.",
        userId,
        otpSent: true,
        // In development, return OTP for testing
        ...(process.env.NODE_ENV === "development" && { otp }),
      },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 })
    }

    console.error("Signup error:", error)
    const errorMessage = error instanceof Error ? error.message : "Internal server error"
    return NextResponse.json(
      { 
        error: "Internal server error",
        details: process.env.NODE_ENV === "development" ? errorMessage : undefined
      },
      { status: 500 }
    )
  }
}
