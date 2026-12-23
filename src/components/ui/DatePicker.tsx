import { useMemo, useState } from 'react'
import { Popover } from '@base-ui/react/popover'
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react'
import { addDays, getTodayDateString } from '../../lib/format'

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const

function parseYmd(dateStr: string): { year: number; month: number; day: number } {
  const [y, m, d] = dateStr.split('-').map(Number)
  const fallback = new Date()
  return {
    year: y || fallback.getFullYear(),
    month: (m || fallback.getMonth() + 1) - 1,
    day: d || fallback.getDate(),
  }
}

function toYmd(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function formatTriggerDate(dateStr: string, todayStr: string): string {
  const { year, month, day } = parseYmd(dateStr)
  const dt = new Date(Date.UTC(year, month, day, 12, 0, 0))
  const formatted = new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  }).format(dt)

  if (dateStr === todayStr) return `Today, ${formatted.replace(/^[^,]+,\s*/, '')}`
  if (dateStr === addDays(todayStr, 1)) {
    return `Tomorrow, ${formatted.replace(/^[^,]+,\s*/, '')}`
  }
  return formatted
}

export function AppDatePicker({
  id,
  ariaLabel = 'Select date',
  value,
  onChange,
  minDate,
  maxDate,
  disabled = false,
  className = '',
  timeZone = 'Asia/Manila',
}: {
  id?: string
  ariaLabel?: string
  value: string
  onChange: (dateStr: string) => void
  minDate?: string
  maxDate?: string
  disabled?: boolean
  className?: string
  timeZone?: string
}) {
  const todayStr = useMemo(() => getTodayDateString(timeZone), [timeZone])
  const [open, setOpen] = useState(false)
  const initial = parseYmd(value || todayStr)
  const [viewYear, setViewYear] = useState(initial.year)
  const [viewMonth, setViewMonth] = useState(initial.month)

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      const parsed = parseYmd(value || todayStr)
      setViewYear(parsed.year)
      setViewMonth(parsed.month)
    }
    setOpen(nextOpen)
  }

  function prevMonth() {
    if (viewMonth === 0) {
      setViewMonth(11)
      setViewYear((y) => y - 1)
    } else {
      setViewMonth((m) => m - 1)
    }
  }

  function nextMonth() {
    if (viewMonth === 11) {
      setViewMonth(0)
      setViewYear((y) => y + 1)
    } else {
      setViewMonth((m) => m + 1)
    }
  }

  const cells = useMemo(() => {
    const firstWeekday = new Date(Date.UTC(viewYear, viewMonth, 1)).getUTCDay()
    const daysInMonth = new Date(
      Date.UTC(viewYear, viewMonth + 1, 0),
    ).getUTCDate()

    const list: Array<{ ymd: string; day: number } | null> = []
    for (let i = 0; i < firstWeekday; i++) {
      list.push(null)
    }
    for (let d = 1; d <= daysInMonth; d++) {
      list.push({ ymd: toYmd(viewYear, viewMonth, d), day: d })
    }
    return list
  }, [viewYear, viewMonth])

  function isOutOfBounds(ymd: string): boolean {
    if (minDate && ymd < minDate) return true
    if (maxDate && ymd > maxDate) return true
    return false
  }

  function selectDate(ymd: string) {
    if (isOutOfBounds(ymd)) return
    onChange(ymd)
    setOpen(false)
  }

  const tomorrowStr = useMemo(() => addDays(todayStr, 1), [todayStr])

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Popover.Trigger
        id={id}
        disabled={disabled}
        aria-label={ariaLabel}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#1c1916] px-3 py-2.5 text-left text-sm font-medium text-[#f5f0e8] transition-colors hover:border-white/20 focus-visible:border-[#d4a853]/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d4a853]/25 disabled:cursor-not-allowed disabled:opacity-45 sm:px-3.5 ${className}`}
      >
        <span className="flex items-center gap-2 truncate">
          <CalendarIcon className="h-4 w-4 shrink-0 text-[#d4a853]" />
          <span className="truncate">{formatTriggerDate(value, todayStr)}</span>
        </span>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Positioner
          sideOffset={8}
          collisionPadding={12}
          align="start"
          className="z-60 outline-none"
        >
          <Popover.Popup className="w-[min(300px,calc(100vw-24px))] rounded-2xl border border-white/12 bg-[#1a1714] p-3.5 text-[#f5f0e8] shadow-[0_20px_60px_rgba(0,0,0,0.72)] outline-none transition-all duration-150 data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0">
            {/* Quick Presets */}
            <div className="mb-3 flex items-center gap-1.5 border-b border-white/8 pb-3">
              {[
                { label: 'Today', ymd: todayStr },
                { label: 'Tomorrow', ymd: tomorrowStr },
              ].map((preset) => {
                const blocked = isOutOfBounds(preset.ymd)
                const active = value === preset.ymd
                return (
                  <button
                    key={preset.label}
                    type="button"
                    disabled={blocked}
                    onClick={() => selectDate(preset.ymd)}
                    className={`flex-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-35 ${
                      active
                        ? 'bg-[#d4a853] text-[#141210]'
                        : 'bg-white/6 text-stone-300 hover:bg-white/12 hover:text-[#f5f0e8]'
                    }`}
                  >
                    {preset.label}
                  </button>
                )
              })}
            </div>

            {/* Month Header */}
            <div className="mb-2.5 flex items-center justify-between px-0.5">
              <button
                type="button"
                onClick={prevMonth}
                aria-label="Previous month"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-white/8 hover:text-[#f5f0e8]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div className="text-sm font-semibold tracking-tight text-[#f5f0e8]">
                {MONTHS[viewMonth]} {viewYear}
              </div>
              <button
                type="button"
                onClick={nextMonth}
                aria-label="Next month"
                className="flex h-7 w-7 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-white/8 hover:text-[#f5f0e8]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {/* Weekday Labels */}
            <div className="mb-1 grid grid-cols-7 text-center">
              {WEEKDAYS.map((day) => (
                <div
                  key={day}
                  className="py-1 text-[11px] font-medium text-stone-500"
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Day Grid */}
            <div className="grid grid-cols-7 gap-0.5">
              {cells.map((cell, idx) => {
                if (!cell) {
                  return <div key={`empty-${idx}`} className="h-8 w-8" />
                }
                const disabledDay = isOutOfBounds(cell.ymd)
                const isSelected = cell.ymd === value
                const isToday = cell.ymd === todayStr

                return (
                  <button
                    key={cell.ymd}
                    type="button"
                    disabled={disabledDay}
                    onClick={() => selectDate(cell.ymd)}
                    aria-pressed={isSelected}
                    className={`relative mx-auto flex h-8 w-8 items-center justify-center rounded-lg text-xs font-medium tabular-nums transition-colors ${
                      isSelected
                        ? 'bg-[#d4a853] font-semibold text-[#141210] shadow-xs'
                        : disabledDay
                          ? 'cursor-not-allowed text-stone-700'
                          : isToday
                            ? 'bg-[#d4a853]/15 font-semibold text-[#e7c57c] ring-1 ring-[#d4a853]/50 hover:bg-[#d4a853]/25'
                            : 'text-stone-300 hover:bg-white/10 hover:text-[#f5f0e8]'
                    }`}
                  >
                    {cell.day}
                  </button>
                )
              })}
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
