import { NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/middleware/auth"
import { query } from "@/lib/db"
import { hasFeatureAccess } from "@/lib/subscription/features"

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request)

  if (auth instanceof NextResponse) {
    return auth
  }

  try {
    const { searchParams } = new URL(request.url)
    const featureName = searchParams.get("feature")

    // Get user's subscription
    const subscriptionResult = await query(
      `SELECT tier, status, current_period_end
       FROM subscriptions
       WHERE user_id = $1`,
      [auth.user.userId]
    )

    let tier: "free" | "premium" = "free"
    let status = "active"

    if (subscriptionResult.rows.length > 0) {
      const sub = subscriptionResult.rows[0]
      tier = sub.tier
      status = sub.status

      // Check if subscription is expired
      if (sub.current_period_end && new Date(sub.current_period_end) < new Date()) {
        status = "expired"
        tier = "free"
      }
    }

    // If checking specific feature access
    if (featureName) {
      const hasAccess = hasFeatureAccess(tier, featureName)
      return NextResponse.json({
        hasAccess,
        tier,
        status,
        feature: featureName,
      })
    }

    return NextResponse.json({
      tier,
      status,
      isPremium: tier === "premium" && status === "active",
    })
  } catch (error) {
    console.error("Check subscription error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
