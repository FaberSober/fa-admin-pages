import { describe, expect, it } from 'vitest';
import { activityGrid } from './activityGrid';

const day = (date: string, total: number) => ({ date, total, errors: 0, users: 1, duration: 20 });

describe('每日 API 调用热力图', () => {
  it('跨年按周一开始新列，缺失日不计入连续活跃', () => {
    const grid = activityGrid({ start: '2023-12-31', end: '2024-01-03' },
      [day('2023-12-31', 10), day('2024-01-02', 50), day('2024-01-03', 90)]);
    expect(grid.total).toBe(150);
    expect(grid.streak).toBe(2);
    expect(grid.weeks).toBe(2);
    expect(grid.cells[0]).toMatchObject({ row: 8, column: 2 });
    expect(grid.cells[1]).toMatchObject({ row: 2, column: 3, level: 0 });
    expect(grid.cells[1].day).toBeUndefined();
  });

  it('闰日、零请求与无数据分别处理', () => {
    const grid = activityGrid({ start: '2024-02-28', end: '2024-03-01' }, [day('2024-02-29', 0)]);
    expect(grid.cells).toHaveLength(3);
    expect(grid.cells[1].day?.total).toBe(0);
    expect(grid.streak).toBe(0);
    expect(grid.total).toBe(0);
  });

  it('按非零调用分位数分色', () => {
    const days = [0, 1, 10, 20, 500000].map((n, i) => day('2025-01-0' + (i + 1), n));
    expect(activityGrid({ start: days[0].date, end: days[4].date }, days).cells.map((cell) => cell.level)).toEqual([0, 1, 2, 3, 4]);
  });
});
