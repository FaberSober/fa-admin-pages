import { describe, expect, it } from 'vitest';
import { getPageDensityCssVariables, pageDensityTokens, resolvePageDensity } from './PageDensityLayout';

describe('管理端页面密度', () => {
  it.each([undefined, null, 'unknown', 'toString'])('对无效或缺失的偏好 %s 使用紧凑档', (value) => {
    expect(resolvePageDensity(value)).toBe('compact');
  });

  it('仅在紧凑档缩小表格单元格的横向内边距', () => {
    expect(getPageDensityCssVariables('compact')['--fa-table-cell-padding-inline']).toBe('8px');
    expect(getPageDensityCssVariables('standard')['--fa-table-cell-padding-inline']).toBe('var(--fa-control-padding-inline)');
    expect(getPageDensityCssVariables('spacious')['--fa-table-cell-padding-inline']).toBe('var(--fa-control-padding-inline)');
  });

  it.each([
    ['compact', 24, 28, 36, 12, 13, 32, 12],
    ['standard', 28, 32, 40, 13, 14, 36, 24],
    ['spacious', 32, 36, 44, 14, 15, 40, 24],
  ] as const)('为 %s 应用控件尺寸、表格密度和表单间距', (value, controlHeightSM, controlHeight, controlHeightLG, fontSizeSM, fontSize, rowHeight, formItemMarginBottom) => {
    const density = resolvePageDensity(value);
    expect(density).toBe(value);
    expect(pageDensityTokens[density]).toMatchObject({ controlHeightSM, controlHeight, controlHeightLG, fontSizeSM, fontSize, formItemMarginBottom });
    expect(getPageDensityCssVariables(density)).toMatchObject({
      '--fa-control-height': `${controlHeight}px`,
      '--fa-control-font-size': `${fontSize}px`,
      '--fa-control-font-size-sm': `${fontSizeSM}px`,
      '--fa-query-area-height': `${controlHeight + 16}px`,
      '--fa-table-row-height-compact': `${rowHeight}px`,
    });
  });
});
