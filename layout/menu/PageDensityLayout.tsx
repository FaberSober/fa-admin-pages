import { createContext, type ReactNode, useLayoutEffect } from 'react';
import { useLocalStorage } from 'react-use';

export const pageDensityTokens = {
  compact: { controlHeightSM: 24, controlHeight: 28, controlHeightLG: 36, fontSizeSM: 12, fontSize: 13, fontSizeLG: 14, formItemMarginBottom: 12 },
  standard: { controlHeightSM: 28, controlHeight: 32, controlHeightLG: 40, fontSizeSM: 13, fontSize: 14, fontSizeLG: 16, formItemMarginBottom: 24 },
  spacious: { controlHeightSM: 32, controlHeight: 36, controlHeightLG: 44, fontSizeSM: 14, fontSize: 15, fontSizeLG: 16, formItemMarginBottom: 24 },
};

export type PageDensity = keyof typeof pageDensityTokens;
export const DEFAULT_PAGE_DENSITY: PageDensity = 'compact';

export function resolvePageDensity(value: unknown): PageDensity {
  return value === 'standard' || value === 'spacious' ? value : DEFAULT_PAGE_DENSITY;
}

export function getPageDensityCssVariables(density: PageDensity) {
  const { controlHeightSM, controlHeight, controlHeightLG, fontSizeSM, fontSize } = pageDensityTokens[density];
  return {
    '--fa-control-height-sm': `${controlHeightSM}px`,
    '--fa-control-height': `${controlHeight}px`,
    '--fa-control-height-lg': `${controlHeightLG}px`,
    '--fa-control-font-size': `${fontSize}px`,
    '--fa-control-font-size-sm': `${fontSizeSM}px`,
    '--fa-table-toolbar-height': `${controlHeight + 12}px`,
    '--fa-query-area-height': `${controlHeight + 16}px`,
    '--fa-table-cell-padding-inline': density === 'compact' ? '8px' : 'var(--fa-control-padding-inline)',
    '--fa-table-header-height': `${controlHeight + 8}px`,
    '--fa-table-row-height': `${controlHeight + 8}px`,
    '--fa-table-row-height-compact': `${controlHeight + 4}px`,
  };
}

export const PageDensityContext = createContext<{
  pageDensity: PageDensity;
  setPageDensity: (value: PageDensity) => void;
}>({ pageDensity: DEFAULT_PAGE_DENSITY, setPageDensity: () => {} });

export default function PageDensityLayout({ children }: { children: ReactNode }) {
  const [storedDensity, setPageDensity] = useLocalStorage<PageDensity>('MenuLayout.pageDensity', DEFAULT_PAGE_DENSITY);
  const pageDensity = resolvePageDensity(storedDensity);

  useLayoutEffect(() => {
    // 挂载到 body 的弹层与业务页面共享密度变量。
    const { style } = document.body;
    const previousValues = Object.entries(getPageDensityCssVariables(pageDensity)).map(([name, value]) => {
      const previous = { name, value: style.getPropertyValue(name), priority: style.getPropertyPriority(name) };
      style.setProperty(name, value);
      return previous;
    });
    return () => {
      for (const { name, value, priority } of previousValues) {
        style.setProperty(name, value, priority);
      }
    };
  }, [pageDensity]);

  return <PageDensityContext.Provider value={{ pageDensity, setPageDensity }}>{children}</PageDensityContext.Provider>;
}
