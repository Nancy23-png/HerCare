"use client"

import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
} from "date-fns"

interface CalendarProps {
  selected?: Date
  onSelect?: (date: Date) => void
  className?: string
}

export function Calendar({ selected, onSelect, className }: CalendarProps) {
  const [currentMonth, setCurrentMonth] = React.useState(new Date())

  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(currentMonth)
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd })

  // Get days from previous month to fill the first week
  const startDay = monthStart.getDay()
  const previousMonthDays = Array.from({ length: startDay }, (_, i) => {
    const date = new Date(monthStart)
    date.setDate(date.getDate() - startDay + i)
    return date
  })

  // Get days from next month to fill the last week
  const endDay = monthEnd.getDay()
  const nextMonthDays = Array.from({ length: 6 - endDay }, (_, i) => {
    const date = new Date(monthEnd)
    date.setDate(date.getDate() + i + 1)
    return date
  })

  const allDays = [...previousMonthDays, ...daysInMonth, ...nextMonthDays]

  const handlePreviousMonth = () => {
    setCurrentMonth(subMonths(currentMonth, 1))
  }

  const handleNextMonth = () => {
    setCurrentMonth(addMonths(currentMonth, 1))
  }

  const handleDateClick = (date: Date) => {
    if (onSelect && isSameMonth(date, currentMonth)) {
      onSelect(date)
    }
  }

  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

  return (
    <div className={cn("p-4", className)}>
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={handlePreviousMonth}
          className="p-2 hover:bg-accent rounded-md transition-colors"
          type="button"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <h3 className="font-semibold text-lg">
          {format(currentMonth, "MMMM yyyy")}
        </h3>
        <button
          onClick={handleNextMonth}
          className="p-2 hover:bg-accent rounded-md transition-colors"
          type="button"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-2">
        {weekDays.map((day) => (
          <div key={day} className="text-center text-sm font-medium text-muted-foreground p-2">
            {day}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {allDays.map((date, idx) => {
          const isCurrentMonth = isSameMonth(date, currentMonth)
          const isSelected = selected && isSameDay(date, selected)
          const isToday = isSameDay(date, new Date())

          return (
            <button
              key={idx}
              onClick={() => handleDateClick(date)}
              className={cn(
                "aspect-square p-2 text-sm rounded-md transition-colors",
                !isCurrentMonth && "text-muted-foreground opacity-40",
                isCurrentMonth && "hover:bg-accent",
                isSelected && "bg-primary text-primary-foreground font-semibold",
                !isSelected && isToday && "bg-accent font-semibold",
                !isSelected && !isToday && isCurrentMonth && "hover:bg-accent/50"
              )}
              type="button"
            >
              {format(date, "d")}
            </button>
          )
        })}
      </div>
    </div>
  )
}
