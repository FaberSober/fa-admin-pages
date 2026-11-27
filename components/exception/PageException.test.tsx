import { ThemeLayoutContext } from '@fa/ui';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import PageException from './PageException';
import { pageExceptionPresets } from './pageExceptionPresets';

describe('PageException SVG 插画与主题适配', () => {
  it('全部预设状态在亮色模式下均渲染 SVG 插画并使用亮色背景圆', () => {
    for (const preset of pageExceptionPresets) {
      const html = renderToStaticMarkup(<PageException status={preset.status} />);
      expect(html).toContain('<svg');
      expect(html).toContain('#E4EBF7');
      expect(html).toContain(preset.title);
    }
  });

  it('暗色模式下自动切换深蓝灰背景圆与暗色柔和配色', () => {
    for (const status of ['403', '404', '500'] as const) {
      const html = renderToStaticMarkup(
        <ThemeLayoutContext.Provider value={{ themeDark: true } as never}>
          <PageException status={status} />
        </ThemeLayoutContext.Provider>,
      );
      expect(html).toContain('#1D283A');
      expect(html).not.toContain('#E4EBF7');
    }
  });
});
