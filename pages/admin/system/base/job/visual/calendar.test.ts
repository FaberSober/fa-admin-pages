import { describe, expect, it } from 'vitest';
import { calendarDaySummary, calendarHeatLevel, calendarNeedsSixRows, calendarPlanHeight, calendarStatus, calendarTrend } from './calendar';

it('计划背景柱使用今日执行与剩余计划之和，未来日期只使用计划数', () => {
  expect(calendarPlanHeight('2024-02-02', '2024-02-02', 833, 337)).toBe(1170);
  expect(calendarPlanHeight('2024-02-03', '2024-02-02', null, 1200)).toBe(1200);
  expect(calendarPlanHeight('2024-02-01', '2024-02-02', 100, 50)).toBeNull();
  expect(calendarPlanHeight('2024-02-02', '2024-02-02', 833, undefined)).toBeNull();
});

describe('日历执行状态', () => {
  it('仅全部成功时显示绿色，有失败显示红色，其余不显示角标', () => {
    const day = { date: '2024-02-01', total: 2, success: 2, failed: 0 };
    expect(calendarStatus(day)).toBe('success');
    expect(calendarStatus({ ...day, success: 1, failed: 1 })).toBe('error');
    expect(calendarStatus({ ...day, success: 1 })).toBeUndefined();
    expect(calendarStatus(undefined)).toBeUndefined();
  });
});

it('按当月最大执行量分级，空数据不着色', () => {
  const day = { date: '2024-02-01', total: 100, success: 100, failed: 0 };
  expect(calendarHeatLevel(undefined, 'volume', 100)).toBe(0);
  expect(calendarHeatLevel({ ...day, total: 0 }, 'volume', 100)).toBe(0);
  expect([25, 26, 50, 51, 75, 76, 100].map(total => calendarHeatLevel({ ...day, total }, 'volume', 100))).toEqual([1, 2, 2, 3, 3, 4, 4]);
});

it('按失败占全部执行的比例分级并展示统计', () => {
  const day = { date: '2024-02-01', total: 100, success: 75, failed: 25 };
  expect([0, 25, 26, 50, 51, 75, 76, 100].map(failed => calendarHeatLevel({ ...day, failed }, 'failure', 100))).toEqual([0, 1, 2, 2, 3, 3, 4, 4]);
  expect(calendarDaySummary(day)).toBe('执行 100 次，失败 25 次，失败率 25%');
  expect(calendarDaySummary({ ...day, total: 3, failed: 1 })).toBe('执行 3 次，失败 1 次，失败率 33.3%');
  expect(calendarDaySummary(undefined)).toBe('无执行记录');
});

it('月度趋势补齐成功、失败次数，未来无记录日期不显示零值', () => {
  const points = calendarTrend('2024-02', 29, {
    '2024-02-01': { date: '2024-02-01', total: 6, success: 3, failed: 1, finished: 5 },
    '2024-01-31': { date: '2024-01-31', total: 9, success: 9, failed: 0 },
  }, '2024-02-02');
  expect(points).toHaveLength(29);
  expect(points[0]).toEqual({ date: '2024-02-01', total: 6, success: 3, failed: 1, other: 2, rate: 60 });
  expect(points[1]).toEqual({ date: '2024-02-02', total: 0, success: 0, failed: 0, other: 0, rate: null });
  expect(points[2]).toEqual({ date: '2024-02-03', total: null, success: null, failed: null, other: null, rate: null });
});

it('根据本地一周起始日仅在需要时保留第六周', () => {
  expect(calendarNeedsSixRows(6, 31, 0)).toBe(true);
  expect(calendarNeedsSixRows(0, 31, 0)).toBe(false);
  expect(calendarNeedsSixRows(0, 31, 1)).toBe(true);
  expect(calendarNeedsSixRows(1, 28, 1)).toBe(false);
});
