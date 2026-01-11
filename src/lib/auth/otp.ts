import { query } from "@/lib/db"
import { v4 as uuidv4 } from "uuid"

const OTP_EXPIRY_MINUTES = 10
const OTP_LENGTH = 6

export type OTPType = "email_verification" | "phone_verification" | "login" | "password_reset"

/**
 * Generate a random 6-digit OTP
 */
export function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString()
}

/**
 * Create and store an OTP code
 */
export async function createOTP(
  userId: string | null,
  email: string | null,
  phone: string | null,
  type: OTPType
): Promise<string> {
  if (!email && !phone) {
    throw new Error("Either email or phone must be provided")
  }

  const code = generateOTP()
  const expiresAt = new Date()
  expiresAt.setMinutes(expiresAt.getMinutes() + OTP_EXPIRY_MINUTES)

  await query(
    `INSERT INTO otp_codes (id, user_id, email, phone, code, type, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [uuidv4(), userId, email, phone, code, type, expiresAt]
  )

  return code
}

/**
 * Verify an OTP code
 */
export async function verifyOTP(
  code: string,
  email: string | null,
  phone: string | null,
  type: OTPType
): Promise<{ valid: boolean; userId: string | null }> {
  if (!email && !phone) {
    return { valid: false, userId: null }
  }

  const result = await query(
    `SELECT user_id, expires_at, used_at
     FROM otp_codes
     WHERE code = $1
       AND (email = $2 OR phone = $3)
       AND type = $4
       AND used_at IS NULL
     ORDER BY created_at DESC
     LIMIT 1`,
    [code, email, phone, type]
  )

  if (result.rows.length === 0) {
    return { valid: false, userId: null }
  }

  const otpRecord = result.rows[0]
  const expiresAt = new Date(otpRecord.expires_at)
  const now = new Date()

  if (now > expiresAt) {
    return { valid: false, userId: null }
  }

  // Mark OTP as used
  await query(
    `UPDATE otp_codes SET used_at = CURRENT_TIMESTAMP WHERE code = $1`,
    [code]
  )

  return { valid: true, userId: otpRecord.user_id }
}

/**
 * Clean up expired OTPs (can be run as a cron job)
 */
export async function cleanupExpiredOTPs(): Promise<void> {
  await query(
    `DELETE FROM otp_codes WHERE expires_at < CURRENT_TIMESTAMP OR used_at IS NOT NULL`
  )
}
