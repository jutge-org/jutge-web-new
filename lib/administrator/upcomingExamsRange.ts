import dayjs from 'dayjs'
import isoWeek from 'dayjs/plugin/isoWeek'

dayjs.extend(isoWeek)

/** Matches the administrator Exams page dual-range slider limits. */
export const ADMIN_UPCOMING_EXAMS_DAYS_BEFORE = 14
export const ADMIN_UPCOMING_EXAMS_DAYS_AFTER = 14

export function upcomingExamsCalendarWeekCount(daysBefore: number, daysAfter: number): number {
    const today = dayjs()
    const gridStart = today.subtract(daysBefore, 'day').startOf('isoWeek')
    const gridEnd = today.add(daysAfter, 'day').endOf('isoWeek')
    const totalDays = gridEnd.diff(gridStart, 'day') + 1
    return Math.ceil(totalDays / 7)
}

export function upcomingExamsCalendarStart(daysBefore: number): dayjs.Dayjs {
    return dayjs().subtract(daysBefore, 'day').startOf('isoWeek')
}