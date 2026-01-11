/**
 * Core Type Definitions for HerCare Platform
 */

export type UserRole = "user" | "admin" | "doctor" | "moderator"

export type LifeStage = "teen" | "adult" | "pcos" | "postpartum" | "fitness" | "menopause"

export type CyclePhase = "menstrual" | "follicular" | "ovulation" | "luteal"

export interface User {
  id: string
  email: string
  phone?: string
  name?: string
  role: UserRole
  lifeStage?: LifeStage
  isAnonymous: boolean
  createdAt: Date
  updatedAt: Date
}

export interface HealthProfile {
  id: string
  userId: string
  age?: number
  height?: number // in cm
  weight?: number // in kg
  cycleLength?: number // days
  periodLength?: number // days
  lastPeriodStart?: Date
  conditions?: string[] // PCOS, Endometriosis, etc.
  medications?: string[]
  emergencyContact?: {
    name: string
    phone: string
    relationship: string
  }
  createdAt: Date
  updatedAt: Date
}

export interface CycleLog {
  id: string
  userId: string
  periodStart: Date
  periodEnd?: Date
  cycleLength?: number
  phase: CyclePhase
  symptoms?: SymptomLog[]
  notes?: string
  createdAt: Date
  updatedAt: Date
}

export interface SymptomLog {
  id: string
  cycleLogId: string
  date: Date
  mood?: number // 1-10 scale
  energy?: number // 1-10 scale
  pain?: number // 1-10 scale
  acne?: boolean
  cravings?: string[]
  notes?: string
  createdAt: Date
}

export interface PCOSLog {
  id: string
  userId: string
  date: Date
  symptomIntensity: number // 1-10
  flareUp: boolean
  weight?: number
  bmi?: number
  medicationTaken: boolean
  notes?: string
  createdAt: Date
}

export interface MoodLog {
  id: string
  userId: string
  date: Date
  mood: number // 1-10
  anxiety?: number // 1-10
  stress?: number // 1-10
  notes?: string
  tags?: string[]
  createdAt: Date
}

export interface FitnessLog {
  id: string
  userId: string
  date: Date
  activityType: string
  duration: number // minutes
  intensity: "low" | "medium" | "high"
  cyclePhase?: CyclePhase
  notes?: string
  createdAt: Date
}

export interface SOSLog {
  id: string
  userId: string
  triggeredAt: Date
  location?: {
    lat: number
    lng: number
  }
  contactsNotified: string[]
  resolvedAt?: Date
  createdAt: Date
}

export interface CommunityPost {
  id: string
  userId?: string // null if anonymous
  isAnonymous: boolean
  title: string
  content: string
  category: string
  tags?: string[]
  upvotes: number
  comments: number
  isModerated: boolean
  createdAt: Date
  updatedAt: Date
}

export interface Subscription {
  id: string
  userId: string
  tier: "free" | "premium"
  status: "active" | "cancelled" | "expired"
  startDate: Date
  endDate?: Date
  createdAt: Date
  updatedAt: Date
}
