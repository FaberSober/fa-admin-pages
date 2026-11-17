export type CalendarDay = { date: string; total: number; success: number; failed: number; finished?: number };
export type CalendarHeatMode = 'volume' | 'failure';

export function calendarPlanHeight(date: string, today: string, total: number | null, plan: number | undefined) {
  if (date < today || plan == null) return null;
  return date === today ? (total ?? 0) + plan : plan;
}

/** 月度日历数据按日期补齐，未来无记录日期保持空值。 */
export function calendarTrend(month: string, daysInMonth: number, days: Record<string, CalendarDay>, today: string) {
  return Array.from({ length: daysInMonth }, (_, index) => {
    const date = `${month}-${String(index + 1).padStart(2, '0')}`;
    const day = days[date];
    const success = Number(day?.success ?? 0);
    const failed = Number(day?.failed ?? 0);
    const total = Number(day?.total ?? 0);
    const future = date > today && !day;
    const finished = day?.finished == null ? null : Number(day.finished);
    return { date, total: future ? null : total, success: future ? null : success, failed: future ? null : failed, other: future ? null : Math.max(0, total - success - failed), rate: finished != null && finished > 0 ? Number((success * 100 / finished).toFixed(1)) : null };
  });
}

/** 0 为无着色；执行量相对当月最大值，失败率按固定百分比分级。 */
export function calendarHeatLevel(day: CalendarDay | undefined, mode: CalendarHeatMode, monthMax: number): number {
  const total = Number(day?.total ?? 0);
  if (!Number.isFinite(total) || total <= 0) return 0;
  const value = mode === 'volume' ? total / Math.max(1, monthMax) : Number(day?.failed ?? 0) / total;
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.min(4, Math.ceil(value * 4));
}

export function calendarDaySummary(day: CalendarDay | undefined): string {
  const total = Number(day?.total ?? 0);
  const failed = Number(day?.failed ?? 0);
  if (!Number.isFinite(total) || total <= 0) return '无执行记录';
  const rate = Number.isFinite(failed) ? `${Number((failed / total * 100).toFixed(1))}%` : '未知';
  return `执行 ${total} 次，失败 ${failed} 次，失败率 ${rate}`;
}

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
