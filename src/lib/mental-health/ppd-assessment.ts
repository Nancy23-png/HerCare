/**
 * Edinburgh Postnatal Depression Scale (EPDS) Assessment
 * This is a validated screening tool for postpartum depression
 */

export interface EPDSQuestion {
  id: number
  question: string
  options: { value: number; label: string }[]
}

export const EPDS_QUESTIONS: EPDSQuestion[] = [
  {
    id: 1,
    question: "I have been able to laugh and see the funny side of things",
    options: [
      { value: 0, label: "As much as I always could" },
      { value: 1, label: "Not quite so much now" },
      { value: 2, label: "Definitely not so much now" },
      { value: 3, label: "Not at all" },
    ],
  },
  {
    id: 2,
    question: "I have looked forward with enjoyment to things",
    options: [
      { value: 0, label: "As much as I ever did" },
      { value: 1, label: "Rather less than I used to" },
      { value: 2, label: "Definitely less than I used to" },
      { value: 3, label: "Hardly at all" },
    ],
  },
  {
    id: 3,
    question: "I have blamed myself unnecessarily when things went wrong",
    options: [
      { value: 3, label: "Yes, most of the time" },
      { value: 2, label: "Yes, some of the time" },
      { value: 1, label: "Not very often" },
      { value: 0, label: "No, never" },
    ],
  },
  {
    id: 4,
    question: "I have been anxious or worried for no good reason",
    options: [
      { value: 0, label: "No, not at all" },
      { value: 1, label: "Hardly ever" },
      { value: 2, label: "Yes, sometimes" },
      { value: 3, label: "Yes, very often" },
    ],
  },
  {
    id: 5,
    question: "I have felt scared or panicky for no very good reason",
    options: [
      { value: 3, label: "Yes, quite a lot" },
      { value: 2, label: "Yes, sometimes" },
      { value: 1, label: "No, not much" },
      { value: 0, label: "No, not at all" },
    ],
  },
  {
    id: 6,
    question: "Things have been getting on top of me",
    options: [
      { value: 3, label: "Yes, most of the time I haven't been able to cope at all" },
      { value: 2, label: "Yes, sometimes I haven't been coping as well as usual" },
      { value: 1, label: "No, most of the time I have coped quite well" },
      { value: 0, label: "No, I have been coping as well as ever" },
    ],
  },
  {
    id: 7,
    question: "I have been so unhappy that I have had difficulty sleeping",
    options: [
      { value: 3, label: "Yes, most of the time" },
      { value: 2, label: "Yes, sometimes" },
      { value: 1, label: "Not very often" },
      { value: 0, label: "No, not at all" },
    ],
  },
  {
    id: 8,
    question: "I have felt sad or miserable",
    options: [
      { value: 3, label: "Yes, most of the time" },
      { value: 2, label: "Yes, quite often" },
      { value: 1, label: "Not very often" },
      { value: 0, label: "No, not at all" },
    ],
  },
  {
    id: 9,
    question: "I have been so unhappy that I have been crying",
    options: [
      { value: 3, label: "Yes, most of the time" },
      { value: 2, label: "Yes, quite often" },
      { value: 1, label: "Only occasionally" },
      { value: 0, label: "No, never" },
    ],
  },
  {
    id: 10,
    question: "The thought of harming myself has occurred to me",
    options: [
      { value: 3, label: "Yes, quite often" },
      { value: 2, label: "Sometimes" },
      { value: 1, label: "Hardly ever" },
      { value: 0, label: "Never" },
    ],
  },
]

/**
 * Calculate PPD risk level from EPDS score
 */
export function calculatePPDRisk(score: number): {
  riskLevel: "low" | "moderate" | "high" | "severe"
  message: string
  recommendedAction: string
} {
  if (score >= 0 && score <= 9) {
    return {
      riskLevel: "low",
      message: "Your score suggests minimal signs of depression. Continue monitoring your mood.",
      recommendedAction:
        "Continue self-care practices. Track your mood regularly. Reach out if you notice changes.",
    }
  } else if (score >= 10 && score <= 12) {
    return {
      riskLevel: "moderate",
      message:
        "Your score suggests some signs of depression. It's important to monitor your symptoms.",
      recommendedAction:
        "Consider speaking with a healthcare provider or mental health professional. Continue tracking your mood. Practice self-care.",
    }
  } else if (score >= 13 && score <= 15) {
    return {
      riskLevel: "high",
      message:
        "Your score suggests significant signs of depression. Professional support is recommended.",
      recommendedAction:
        "Please speak with a healthcare provider or mental health professional soon. You don't have to go through this alone. Support is available.",
    }
  } else {
    return {
      riskLevel: "severe",
      message:
        "Your score suggests severe signs of depression. Immediate professional support is strongly recommended.",
      recommendedAction:
        "Please reach out to a healthcare provider or mental health professional immediately. If you're having thoughts of self-harm, please contact a crisis helpline or emergency services right away. You are not alone, and help is available.",
    }
  }
}

/**
 * Detect crisis situations from mood patterns
 */
export function detectCrisis(
  recentMoods: number[],
  recentAnxiety: number[],
  suicidalThoughts: boolean
): {
  isCrisis: boolean
  severity: "moderate" | "high" | "critical"
  message: string
} {
  if (suicidalThoughts) {
    return {
      isCrisis: true,
      severity: "critical",
      message:
        "If you're having thoughts of self-harm, please contact a crisis helpline or emergency services immediately. You are not alone.",
    }
  }

  const avgMood = recentMoods.reduce((a, b) => a + b, 0) / recentMoods.length
  const avgAnxiety = recentAnxiety.reduce((a, b) => a + b, 0) / recentAnxiety.length

  if (avgMood <= 3 && avgAnxiety >= 8) {
    return {
      isCrisis: true,
      severity: "high",
      message:
        "Your recent mood and anxiety levels suggest you may need immediate support. Please consider reaching out to a mental health professional or crisis helpline.",
    }
  }

  if (avgMood <= 4 && recentMoods.length >= 3) {
    return {
      isCrisis: true,
      severity: "moderate",
      message:
        "Your mood has been consistently low. Consider speaking with a healthcare provider or mental health professional.",
    }
  }

  return {
    isCrisis: false,
    severity: "moderate",
    message: "",
  }
}
