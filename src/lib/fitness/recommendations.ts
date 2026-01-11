import { CyclePhase } from "@/types"

export interface WorkoutRecommendation {
  activities: string[]
  intensity: "low" | "medium" | "high"
  duration: number // minutes
  energyLevel: number // 1-10
  recoveryNeeded: boolean
  guidance: string
}

export interface NutritionRecommendation {
  recommendedFoods: string[]
  avoidFoods: string[]
  macronutrientFocus: string
  hydrationGoal: number // ml
  guidance: string
}

/**
 * Get workout recommendations based on cycle phase
 */
export function getWorkoutRecommendation(
  phase: CyclePhase,
  userEnergyLevel?: number
): WorkoutRecommendation {
  const energy = userEnergyLevel || 5

  switch (phase) {
    case "menstrual":
      return {
        activities: ["yoga", "walking", "stretching", "gentle_pilates"],
        intensity: "low",
        duration: 20 - 30,
        energyLevel: 3 - 5,
        recoveryNeeded: true,
        guidance:
          "Your body is doing important work. Rest is essential. Gentle movement like yoga or walking can help with cramps and mood. Listen to your body and don't push yourself.",
      }

    case "follicular":
      return {
        activities: ["strength_training", "cardio", "hiit", "running", "cycling"],
        intensity: "medium",
        duration: 30 - 45,
        energyLevel: 6 - 8,
        recoveryNeeded: false,
        guidance:
          "Your energy is rising! This is a great time for building strength and endurance. Your body is primed for new challenges. Try new workouts or increase intensity.",
      }

    case "ovulation":
      return {
        activities: ["hiit", "strength_training", "running", "cycling", "dancing"],
        intensity: "high",
        duration: 45 - 60,
        energyLevel: 8 - 10,
        recoveryNeeded: false,
        guidance:
          "You're at peak energy! This is your strongest time in the cycle. Push yourself with high-intensity workouts. Your body can handle more now.",
      }

    case "luteal":
      return {
        activities: ["yoga", "pilates", "walking", "light_strength", "swimming"],
        intensity: energy > 6 ? "medium" : "low",
        duration: 20 - 40,
        energyLevel: 4 - 7,
        recoveryNeeded: energy < 5,
        guidance:
          "Your energy may be declining. Focus on moderate activities that feel good. Strength training can help with mood. Rest when you need it.",
      }

    default:
      return {
        activities: ["walking", "yoga"],
        intensity: "low",
        duration: 30,
        energyLevel: 5,
        recoveryNeeded: false,
        guidance: "Listen to your body and move in ways that feel good.",
      }
  }
}

/**
 * Get nutrition recommendations based on cycle phase
 */
export function getNutritionRecommendation(phase: CyclePhase): NutritionRecommendation {
  switch (phase) {
    case "menstrual":
      return {
        recommendedFoods: [
          "iron-rich foods (spinach, lentils, red meat)",
          "magnesium-rich foods (dark chocolate, nuts, seeds)",
          "warm soups",
          "ginger tea",
          "complex carbs (sweet potato, quinoa)",
        ],
        avoidFoods: ["processed foods", "excessive caffeine", "alcohol", "sugary snacks"],
        macronutrientFocus: "iron_and_magnesium",
        hydrationGoal: 2500, // ml
        guidance:
          "Focus on iron-rich foods to replenish what you've lost. Magnesium can help with cramps. Stay hydrated and eat warm, comforting foods.",
      }

    case "follicular":
      return {
        recommendedFoods: [
          "lean proteins (chicken, fish, tofu)",
          "fresh vegetables",
          "whole grains",
          "berries",
          "eggs",
        ],
        avoidFoods: ["excessive processed foods"],
        macronutrientFocus: "balanced",
        hydrationGoal: 2500,
        guidance:
          "Your body is building up. Focus on nutrient-dense foods. Protein supports muscle building. Fresh foods support your rising energy.",
      }

    case "ovulation":
      return {
        recommendedFoods: [
          "protein-rich foods",
          "antioxidant-rich foods (berries, leafy greens)",
          "healthy fats (avocado, nuts)",
          "complex carbs for energy",
        ],
        avoidFoods: ["processed foods", "excessive sugar"],
        macronutrientFocus: "protein_and_antioxidants",
        hydrationGoal: 2500,
        guidance:
          "You're at peak performance. Fuel your body with high-quality proteins and antioxidants. Support your high energy with good nutrition.",
      }

    case "luteal":
      return {
        recommendedFoods: [
          "complex carbs (whole grains, sweet potato)",
          "magnesium-rich foods",
          "B-vitamin rich foods",
          "dark leafy greens",
          "healthy fats",
        ],
        avoidFoods: ["excessive salt", "processed foods", "alcohol"],
        macronutrientFocus: "carbs_and_magnesium",
        hydrationGoal: 2500,
        guidance:
          "Your body may crave carbs - that's normal! Choose complex carbs. Magnesium can help with mood and bloating. Stay hydrated.",
      }

    default:
      return {
        recommendedFoods: ["balanced meals", "fruits", "vegetables", "lean proteins"],
        avoidFoods: ["processed foods"],
        macronutrientFocus: "balanced",
        hydrationGoal: 2500,
        guidance: "Eat a balanced, nutrient-rich diet.",
      }
  }
}

/**
 * Get PCOS-safe nutrition recommendations
 */
export function getPCOSSafeNutrition(): NutritionRecommendation {
  return {
    recommendedFoods: [
      "low-glycemic foods (quinoa, sweet potato)",
      "lean proteins",
      "healthy fats (avocado, olive oil)",
      "anti-inflammatory foods (berries, leafy greens)",
      "fiber-rich foods",
    ],
    avoidFoods: [
      "high-glycemic foods (white bread, white rice)",
      "processed foods",
      "excessive sugar",
      "dairy (if sensitive)",
      "gluten (if sensitive)",
    ],
    macronutrientFocus: "low_glycemic_balanced",
    hydrationGoal: 2500,
    guidance:
      "Focus on low-glycemic, anti-inflammatory foods. Balance your meals with protein, healthy fats, and complex carbs. Listen to your body's responses.",
  }
}

/**
 * Calculate recommended workout duration based on energy level
 */
export function adjustDurationForEnergy(
  baseDuration: number,
  energyLevel: number
): number {
  if (energyLevel >= 8) {
    return baseDuration + 15 // Can do more
  } else if (energyLevel >= 6) {
    return baseDuration // Standard
  } else if (energyLevel >= 4) {
    return Math.max(baseDuration - 10, 15) // Reduce slightly
  } else {
    return Math.max(baseDuration - 20, 10) // Significantly reduce
  }
}
