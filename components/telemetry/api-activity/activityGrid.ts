import type { ActivityDay, ActivityRange } from '@features/fa-admin-pages/services/base/telemetry/apiActivity';
import dayjs from 'dayjs';

const dateFormat = 'YYYY-MM-DD';

export function activityGrid(range: ActivityRange, days: ActivityDay[]) {
  const start = dayjs(range.start);
  const end = dayjs(range.end);
  const offset = (start.day() + 6) % 7;
  const lookup = new Map(days.map((day) => [day.date, day]));
  const values = days.map((day) => day.total).filter(Boolean).sort((a, b) => a - b);
  const limits = [0.25, 0.5, 0.75].map((p) => values[Math.max(0, Math.ceil(values.length * p) - 1)]);
  const cells = Array.from({ length: end.diff(start, 'day') + 1 }, (_, i) => {
    const date = start.add(i, 'day').format(dateFormat);
    const day = lookup.get(date);
    const level = day?.total ? 1 + limits.filter((limit) => day.total > limit).length : 0;
    return { date, day, level, column: Math.floor((i + offset) / 7) + 2, row: (i + offset) % 7 + 2 };
  });
  let streak = 0;
  let index = cells.length - 1;
  if (end.isSame(dayjs(), 'day') && !cells[index]?.day?.total) index--;
  while (index >= 0 && cells[index--].day?.total) streak++;
  return { cells, streak, total: values.reduce((sum, n) => sum + n, 0), weeks: Math.ceil((cells.length + offset) / 7) };
}
