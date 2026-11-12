export type CalendarDay = { date: string; total: number; success: number; failed: number };

export function calendarStatus(day: CalendarDay | undefined): 'error' | 'success' | undefined {
  if (!day || day.total === 0) return undefined;
  if (day.failed > 0) return 'error';
  if (day.success === day.total) return 'success';
  return undefined;
}

/** 周起始日由当前日历语言决定。 */
export function calendarNeedsSixRows(firstWeekday: number, daysInMonth: number, weekStart: number) {
  return (firstWeekday - weekStart + 7) % 7 + daysInMonth > 35;
}
