import nodemailer from "nodemailer"

// Email configuration from environment variables
const SMTP_HOST = process.env.SMTP_HOST || "smtp.gmail.com"
const SMTP_PORT = parseInt(process.env.SMTP_PORT || "587")
const SMTP_USER = process.env.SMTP_USER
const SMTP_PASSWORD = process.env.SMTP_PASSWORD
const SMTP_FROM = process.env.SMTP_FROM || SMTP_USER || "noreply@hercare.com"
const SMTP_FROM_NAME = process.env.SMTP_FROM_NAME || "HerCare"

// Create transporter
let transporter: nodemailer.Transporter | null = null

function getTransporter(): nodemailer.Transporter {
  if (!transporter) {
    if (!SMTP_USER || !SMTP_PASSWORD) {
      console.warn("⚠️  SMTP credentials not configured. Email sending will be disabled.")
      // Create a mock transporter for development
      transporter = nodemailer.createTransport({
        host: "localhost",
        port: 1025,
        secure: false,
        ignoreTLS: true,
      })
    } else {
      transporter = nodemailer.createTransport({
        host: SMTP_HOST,
        port: SMTP_PORT,
        secure: SMTP_PORT === 465, // true for 465, false for other ports
        auth: {
          user: SMTP_USER,
          pass: SMTP_PASSWORD,
        },
      })
    }
  }
  return transporter
}

/**
 * Send OTP email
 */
export async function sendOTPEmail(
  to: string,
  otp: string,
  type: "email_verification" | "login" | "password_reset" = "email_verification"
): Promise<boolean> {
  try {
    const subject =
      type === "email_verification"
        ? "Verify your HerCare email address"
        : type === "password_reset"
        ? "Reset your HerCare password"
        : "Your HerCare login code"

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>${subject}</title>
        </head>
        <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background: linear-gradient(135deg, #fce7f3 0%, #f3e8ff 100%); padding: 30px; border-radius: 12px; margin-bottom: 20px;">
            <h1 style="color: #ec4899; margin: 0; font-size: 28px;">HerCare</h1>
            <p style="color: #6b7280; margin: 5px 0 0 0; font-size: 14px;">Women's Health, Safety & Wellness</p>
          </div>
          
          <div style="background: #ffffff; padding: 30px; border-radius: 8px; box-shadow: 0 2px 4px rgba(0,0,0,0.1);">
            <h2 style="color: #1f2937; margin-top: 0;">${subject}</h2>
            
            <p style="color: #4b5563; font-size: 16px;">
              ${
                type === "email_verification"
                  ? "Thank you for signing up for HerCare! Please verify your email address using the code below:"
                  : type === "password_reset"
                  ? "You requested to reset your password. Use the code below to continue:"
                  : "Use the code below to complete your login:"
              }
            </p>
            
            <div style="background: #f9fafb; border: 2px dashed #e5e7eb; border-radius: 8px; padding: 20px; text-align: center; margin: 30px 0;">
              <div style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #ec4899; font-family: 'Courier New', monospace;">
                ${otp}
              </div>
            </div>
            
            <p style="color: #6b7280; font-size: 14px; margin-top: 20px;">
              This code will expire in 10 minutes. If you didn't request this code, please ignore this email.
            </p>
            
            <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
              Stay safe and healthy,<br>
              <strong>The HerCare Team</strong>
            </p>
          </div>
          
          <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
            <p style="color: #9ca3af; font-size: 12px;">
              This is an automated message. Please do not reply to this email.
            </p>
          </div>
        </body>
      </html>
    `

    const text = `
HerCare - ${subject}

${
  type === "email_verification"
    ? "Thank you for signing up for HerCare! Please verify your email address using the code below:"
    : type === "password_reset"
    ? "You requested to reset your password. Use the code below to continue:"
    : "Use the code below to complete your login:"
}

Your verification code: ${otp}

This code will expire in 10 minutes. If you didn't request this code, please ignore this email.

Stay safe and healthy,
The HerCare Team
    `.trim()

    const mailOptions = {
      from: `"${SMTP_FROM_NAME}" <${SMTP_FROM}>`,
      to,
      subject,
      text,
      html,
    }

    // In development without SMTP, just log the email
    if (!SMTP_USER || !SMTP_PASSWORD) {
      console.log("📧 [DEV MODE] Email would be sent:")
      console.log("To:", to)
      console.log("Subject:", subject)
      console.log("OTP:", otp)
      return true
    }

    try {
      const transporter = getTransporter()
      const info = await transporter.sendMail(mailOptions)
      console.log("✅ Email sent:", info.messageId)
      return true
    } catch (sendError) {
      console.error("❌ Error sending email via SMTP:", sendError)
      // If SMTP fails, log it but don't throw - return false instead
      return false
    }
  } catch (error) {
    console.error("❌ Error in sendOTPEmail:", error)
    return false
  }
}

/**
 * Verify email configuration
 */
export async function verifyEmailConfig(): Promise<boolean> {
  try {
    if (!SMTP_USER || !SMTP_PASSWORD) {
      return false
    }
    await getTransporter().verify()
    return true
  } catch (error) {
    console.error("Email configuration error:", error)
    return false
  }
}
