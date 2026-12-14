import { SmileOutlined } from '@ant-design/icons';
import { DEFAULT_TABLE_EMPTY_DISPLAY, DEFAULT_TABLE_TEXT_ELLIPSIS, type Fa, type TableEmptyDisplay, TableTextEllipsisContext, TableTextEllipsisProvider, ThemeLayoutContext } from '@fa/ui';
import { App as AntdApp, ConfigProvider, type ConfigProviderProps, type ThemeConfig, theme } from 'antd';
import zhCN from 'antd/es/locale/zh_CN';
import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';
import { type ContextType, useContext, useLayoutEffect, useMemo } from 'react';
import { useLocalStorageState } from 'ahooks';
import { PageDensityContext, pageDensityTokens } from '../menu/PageDensityLayout';

dayjs.locale('zh-cn');

// 全局表单提示校验
const validateMessages = {
  required: `'\${label}' 是必选字段`,
};

// 自定义Empty组件内容
const customizeRenderEmpty = () => (
  <div style={{ textAlign: 'center' }}>
    <SmileOutlined style={{ fontSize: 20 }} />
    <div>暂无数据</div>
  </div>
);

export default function AntdThemeLayout({ children }: Fa.BaseChildProps) {
  const { colorPrimary, themeDark } = useContext(ThemeLayoutContext);
  const { pageDensity } = useContext(PageDensityContext);

  const [storedEllipsis, setTableTextEllipsis] = useLocalStorageState<boolean>(
    'MenuLayout.tableTextEllipsis',
    { defaultValue: DEFAULT_TABLE_TEXT_ELLIPSIS },
  );
  const [storedEmptyDisplay, setTableEmptyDisplay] = useLocalStorageState<TableEmptyDisplay>(
    'MenuLayout.tableEmptyDisplay',
    { defaultValue: DEFAULT_TABLE_EMPTY_DISPLAY },
  );
  const tableTextSettings = useMemo<ContextType<typeof TableTextEllipsisContext>>(() => ({
    tableTextEllipsis: storedEllipsis ?? DEFAULT_TABLE_TEXT_ELLIPSIS,
    setTableTextEllipsis,
    tableEmptyDisplay: storedEmptyDisplay === 'blank' ? storedEmptyDisplay : DEFAULT_TABLE_EMPTY_DISPLAY,
    setTableEmptyDisplay,
  }), [storedEllipsis, setTableTextEllipsis, storedEmptyDisplay, setTableEmptyDisplay]);

  const themeConfig = useMemo<ThemeConfig>(() => {
    const { formItemMarginBottom, ...densityTokens } = pageDensityTokens[pageDensity];
    const algorithm = themeDark ? theme.darkAlgorithm : theme.defaultAlgorithm;
    const token = {
      fontFamily: 'var(--s-font-family)',
      fontFamilyCode: 'var(--s-font-family-mono)',
      ...densityTokens,
      borderRadiusSM: 4,
      borderRadius: 4,
      borderRadiusLG: 4,
      colorPrimary,
      colorBgContainer: 'var(--fa-bg-color)',
      colorText: 'var(--fa-text-color)',
      colorTextSecondary: 'var(--fa-subtitle-color)',
    };
    const colors = theme.getDesignToken({ algorithm, token });
    const inputTokens = {
      colorBorder: 'var(--fa-input-border-color)',
      colorTextPlaceholder: 'var(--fa-text-placeholder-color)',
      hoverBorderColor: colors.colorPrimary,
    };

    return {
      algorithm,
      token,
      components: {
        Input: inputTokens,
        Select: inputTokens,
        Checkbox: { colorBorder: 'var(--fa-checkbox-border-color)' },
        Form: { itemMarginBottom: formItemMarginBottom },
        Button: {
          colorPrimary: `var(--fa-primary-solid-bg, ${colors.colorPrimary})`,
          colorPrimaryHover: `var(--fa-primary-solid-hover-bg, ${colors.colorPrimaryHover})`,
          colorPrimaryActive: `var(--fa-primary-solid-active-bg, ${colors.colorPrimaryActive})`,
          primaryColor: 'var(--fa-on-primary-color, #fff)',
          fontWeight: 500,
          paddingInlineSM: 8,
          paddingInline: 12,
          paddingInlineLG: 16,
          contentFontSizeSM: densityTokens.fontSizeSM,
          contentFontSize: densityTokens.fontSize,
          contentFontSizeLG: densityTokens.fontSizeLG,
          iconGap: 6,
          defaultShadow: 'none',
          primaryShadow: 'none',
          dangerShadow: 'none',
        },
        Segmented: { trackBg: themeDark ? '#000' : '#e1e1e1' },
        Splitter: { splitBarSize: 1 },
        // 容器色使用 CSS 变量，交给浏览器混色，避免 Ant Design 预计算出黑色背景。
        Tag: { defaultBg: 'color-mix(in srgb, var(--fa-text-color) 8%, var(--fa-bg-color))' },
        Table: {
          headerBorderRadius: 0,
          headerBg: 'var(--fa-table-header-bg)',
          headerSortActiveBg: 'var(--fa-table-header-bg)',
          headerSortHoverBg: colors.colorFillTertiary,
          bodySortBg: colors.colorBgContainer,
          ...(!themeDark && { rowHoverBg: 'var(--fa-bg-table-hover)' }),
          headerColor: 'var(--fa-table-header-color)',
          headerSplitColor: 'transparent',
          borderColor: 'var(--fa-border-color)',
          cellPaddingBlockSM: (densityTokens.controlHeightSM - 14) / 2,
          cellPaddingInlineSM: pageDensity === 'compact' ? 8 : 12,
        },
        Pagination: {
          itemActiveBg: `var(--fa-primary-solid-bg, ${colors.colorPrimary})`,
          itemActiveColor: 'var(--fa-on-primary-color, #fff)',
          itemActiveColorHover: 'var(--fa-on-primary-color, #fff)',
        },
        Modal: { paddingMD: 12, paddingContentHorizontalLG: 12, contentBg: 'var(--fa-bg-elevated)' },
        Drawer: { padding: 11, paddingLG: 12, colorBgElevated: 'var(--fa-drawer-bg)' },
        Menu: {
          itemColor: 'var(--fa-text-color)',
          itemHoverColor: 'var(--fa-text-color-hover)',
          itemHoverBg: `var(--fa-side-menu-hover, ${colors.colorFillTertiary})`,
          itemActiveBg: `var(--fa-side-menu-selected-bg, ${colors.colorPrimaryBg})`,
          itemSelectedBg: `var(--fa-side-menu-selected-bg, ${colors.colorPrimaryBg})`,
          itemSelectedColor: `var(--fa-side-menu-selected-color, ${colors.colorPrimary})`,
          subMenuItemSelectedColor: `var(--fa-side-menu-selected-color, ${colors.colorPrimary})`,
          itemDisabledColor: 'var(--fa-text-color-disable)',
        },
      },
    };
  }, [colorPrimary, pageDensity, themeDark]);

  const providerProps = useMemo<ConfigProviderProps>(() => ({
    locale: zhCN,
    form: { validateMessages },
    button: { styles: { icon: { fontSize: 'var(--fa-control-icon-size)' } } },
    renderEmpty: customizeRenderEmpty,
    theme: themeConfig,
  }), [themeConfig]);

  // Modal、message 和 notification 的静态方法在独立的 React 根节点中渲染。
  useLayoutEffect(() => {
    ConfigProvider.config({
      holderRender: (node) => <ConfigProvider {...providerProps}>{node}</ConfigProvider>,
    });
    return () => ConfigProvider.config({ holderRender: undefined });
  }, [providerProps]);

  return (
    <ConfigProvider {...providerProps}>
      <AntdApp style={{ height: '100%' }}>
        <TableTextEllipsisContext.Provider value={tableTextSettings}>
          <TableTextEllipsisProvider>{children}</TableTextEllipsisProvider>
        </TableTextEllipsisContext.Provider>
      </AntdApp>
    </ConfigProvider>
  );
}
