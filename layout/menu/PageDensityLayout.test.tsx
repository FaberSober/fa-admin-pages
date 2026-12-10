import { describe, expect, it } from 'vitest';
import { getPageDensityCssVariables, pageDensityTokens, resolvePageDensity } from './PageDensityLayout';

describe('管理端页面密度', () => {
  it.each([undefined, null, 'unknown', 'toString'])('对无效或缺失的偏好 %s 使用紧凑档', (value) => {
    expect(resolvePageDensity(value)).toBe('compact');
  });

  it.each([
    ['compact', 24, 28, 36, 12, 13, 32],
    ['standard', 28, 32, 40, 13, 14, 36],
    ['spacious', 32, 36, 44, 14, 15, 40],
  ] as const)('为 %s 同步控件和表格字号，并保留既有高度', (value, controlHeightSM, controlHeight, controlHeightLG, fontSizeSM, fontSize, rowHeight) => {
    const density = resolvePageDensity(value);
    expect(density).toBe(value);
    expect(pageDensityTokens[density]).toMatchObject({ controlHeightSM, controlHeight, controlHeightLG, fontSizeSM, fontSize });
    expect(getPageDensityCssVariables(density)).toMatchObject({
      '--fa-control-height': `${controlHeight}px`,
      '--fa-control-font-size': `${fontSize}px`,
      '--fa-control-font-size-sm': `${fontSizeSM}px`,
      '--fa-query-area-height': `${controlHeight + 16}px`,
      '--fa-table-row-height-compact': `${rowHeight}px`,
    });
  });
});
