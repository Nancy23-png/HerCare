/**
 * Feature definitions and access control
 */

export type SubscriptionTier = "free" | "premium"

export interface Feature {
  name: string
  description: string
  freeTier: boolean
  premiumTier: boolean
}

export const FEATURES: Record<string, Feature> = {
  cycle_tracking: {
    name: "Cycle Tracking",
    description: "Track your menstrual cycle and symptoms",
    freeTier: true,
    premiumTier: true,
  },
  cycle_predictions: {
    name: "Cycle Predictions",
    description: "Advanced cycle predictions and insights",
    freeTier: true,
    premiumTier: true,
  },
  advanced_insights: {
    name: "Advanced Insights",
    description: "Pattern detection and personalized insights",
    freeTier: false,
    premiumTier: true,
  },
  pcos_tracking: {
    name: "PCOS Tracking",
    description: "PCOS symptom and flare-up tracking",
    freeTier: true,
    premiumTier: true,
  },
  medication_reminders: {
    name: "Medication Reminders",
    description: "Smart medication reminders",
    freeTier: true,
    premiumTier: true,
  },
  doctor_tools: {
    name: "Doctor Tools",
    description: "Health summaries and doctor visit tools",
    freeTier: false,
    premiumTier: true,
  },
  fitness_recommendations: {
    name: "Fitness Recommendations",
    description: "Phase-based workout recommendations",
    freeTier: true,
    premiumTier: true,
  },
  nutrition_guidance: {
    name: "Nutrition Guidance",
    description: "Personalized nutrition recommendations",
    freeTier: true,
    premiumTier: true,
  },
  mood_journaling: {
    name: "Mood Journaling",
    description: "Track your mood and mental health",
    freeTier: true,
    premiumTier: true,
  },
  ppd_assessment: {
    name: "PPD Assessment",
    description: "Postpartum depression risk assessment",
    freeTier: true,
    premiumTier: true,
  },
  ai_assistant: {
    name: "AI Health Assistant",
    description: "Chat with AI for health guidance",
    freeTier: false,
    premiumTier: true,
  },
  community_posting: {
    name: "Community Posting",
    description: "Post in community forums",
    freeTier: false,
    premiumTier: true,
  },
  community_read: {
    name: "Community Access",
    description: "Read community posts",
    freeTier: true,
    premiumTier: true,
  },
  anonymous_mode: {
    name: "Anonymous Mode",
    description: "Use app anonymously",
    freeTier: true,
    premiumTier: true,
  },
  sos_system: {
    name: "SOS System",
    description: "Emergency SOS alerts",
    freeTier: true,
    premiumTier: true,
  },
  location_sharing: {
    name: "Location Sharing",
    description: "Share location with trusted contacts",
    freeTier: false,
    premiumTier: true,
  },
  export_health_data: {
    name: "Export Health Data",
    description: "Export health summaries as PDF",
    freeTier: false,
    premiumTier: true,
  },
  ad_free: {
    name: "Ad-Free Experience",
    description: "No advertisements",
    freeTier: false,
    premiumTier: true,
  },
}

/**
 * Check if user has access to a feature
 */
export function hasFeatureAccess(
  tier: SubscriptionTier,
  featureName: string
): boolean {
  const feature = FEATURES[featureName]
  if (!feature) {
    return false // Unknown feature
  }

  if (tier === "premium") {
    return feature.premiumTier
  }

  return feature.freeTier
}

/**
 * Get all features for a tier
 */
export function getFeaturesForTier(tier: SubscriptionTier): Feature[] {
  return Object.values(FEATURES).filter((feature) =>
    tier === "premium" ? feature.premiumTier : feature.freeTier
  )
}

/**
 * Get premium-only features
 */
export function getPremiumFeatures(): Feature[] {
  return Object.values(FEATURES).filter(
    (feature) => !feature.freeTier && feature.premiumTier
  )
}
