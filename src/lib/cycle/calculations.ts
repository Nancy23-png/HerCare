import { CyclePhase } from "@/types"

/**
 * Calculate cycle phase based on day of cycle
 */
export function calculateCyclePhase(dayOfCycle: number, cycleLength: number = 28): CyclePhase {
  // Typical cycle phases (can be customized per user)
  const menstrualDays = 5
  const ovulationDay = 14 // Approximate, varies per person

  if (dayOfCycle <= menstrualDays) {
    return "menstrual"
  } else if (dayOfCycle <= ovulationDay - 1) {
    return "follicular"
  } else if (dayOfCycle <= ovulationDay + 1) {
    return "ovulation"
  } else {
    return "luteal"
  }
}

/**
 * Calculate ovulation date based on cycle length
 */
export function calculateOvulationDate(
  periodStart: Date,
  cycleLength: number = 28
): Date {
  // Ovulation typically occurs 14 days before next period
  // For a 28-day cycle, that's day 14
  const ovulationDay = cycleLength - 14
  const ovulationDate = new Date(periodStart)
  ovulationDate.setDate(ovulationDate.getDate() + ovulationDay)
  return ovulationDate
}

/**
 * Calculate fertile window (5 days before ovulation + ovulation day)
 */
export function calculateFertileWindow(
  periodStart: Date,
  cycleLength: number = 28
): { start: Date; end: Date } {
  const ovulationDate = calculateOvulationDate(periodStart, cycleLength)
  const start = new Date(ovulationDate)
  start.setDate(start.getDate() - 5)

  const end = new Date(ovulationDate)

  return { start, end }
}

/**
 * Predict next period start date
 */
export function predictNextPeriod(
  lastPeriodStart: Date,
  averageCycleLength: number
): Date {
  const nextPeriod = new Date(lastPeriodStart)
  nextPeriod.setDate(nextPeriod.getDate() + averageCycleLength)
  return nextPeriod
}

/**
 * Calculate average cycle length from cycle history
 */
export function calculateAverageCycleLength(cycleLengths: number[]): number {
  if (cycleLengths.length === 0) {
    return 28 // Default
  }

  const sum = cycleLengths.reduce((acc, length) => acc + length, 0)
  return Math.round(sum / cycleLengths.length)
}

/**
 * Detect irregular cycles
 */
export function detectIrregularCycle(
  cycleLengths: number[],
  threshold: number = 7
): boolean {
  if (cycleLengths.length < 3) {
    return false // Need at least 3 cycles to detect irregularity
  }

  const average = calculateAverageCycleLength(cycleLengths)
  const variance = cycleLengths.some(
    (length) => Math.abs(length - average) > threshold
  )

  return variance
}

/**
 * Get day of current cycle
 */
export function getDayOfCycle(lastPeriodStart: Date, today: Date = new Date()): number {
  const diffTime = today.getTime() - lastPeriodStart.getTime()
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))
  return diffDays + 1 // Day 1 is the first day of period
}

/**
 * Get phase-based guidance message
 */
export function getPhaseGuidance(phase: CyclePhase): string {
  const guidance: Record<CyclePhase, string> = {
    menstrual:
      "This is your period. Rest is important. Your body is doing important work. Be gentle with yourself.",
    follicular:
      "Your energy is rising! This is a great time for new activities and planning. Your body is preparing for ovulation.",
    ovulation:
      "You're at peak fertility. You might feel more energetic and confident. This is a powerful time in your cycle.",
    luteal:
      "Your body is preparing for your next period. You might feel more introspective. Self-care is especially important now.",
  }

  return guidance[phase]
}
