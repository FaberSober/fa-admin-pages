import React, { useContext, useState } from 'react';
import { App as AntdApp, ConfigProvider, theme } from 'antd';

// antd国际化配置
import zhCN from 'antd/es/locale/zh_CN';
import enUS from 'antd/es/locale/en_US';

// i18n国际化
import { IntlProvider } from 'react-intl';
import zhCNMessage from '@/lang/zh_CN';
import enCNMessage from '@/lang/en_US';
import { SmileOutlined } from '@ant-design/icons';
import { type Fa, ThemeLayoutContext } from '@fa/ui';

import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';
import { PageDensityContext, pageDensityTokens } from '../menu/PageDensityLayout';
import LangContext from './context/LangContext';

dayjs.locale('zh-cn');

function handleAntdMessages(lang: string) {
  dayjs.locale('zh-cn');
  switch (lang) {
    case 'zh_CN':
      return zhCN;
    case 'en_US':
      dayjs.locale('en');
      return enUS;
    default:
      return zhCN;
  }
}

function handleMessages(lang: string) {
  switch (lang) {
    case 'zh_CN':
      return zhCNMessage;
    case 'en_US':
      return enCNMessage;
    default:
      return zhCNMessage;
  }
}

// 全局表单提示校验
const validateMessages = {
  // eslint-disable-next-line no-template-curly-in-string
  required: "'${label}' 是必选字段",
};

// 自定义Empty组件内容
const customizeRenderEmpty = () => (
  <div style={{ textAlign: 'center' }}>
    <SmileOutlined style={{ fontSize: 20 }} />
    <div>暂无数据</div>
  </div>
);

/**
 * 国际化组件
 */
export default function LangLayout({ children }: Fa.BaseChildProps) {
  const { colorPrimary, themeDark } = useContext(ThemeLayoutContext);
  const { pageDensity } = useContext(PageDensityContext);
  const { formItemMarginBottom, ...densityTokens } = pageDensityTokens[pageDensity];
  const [locale, setLocale] = useState('zh_CN');

  return (
    <LangContext.Provider
      value={{
        locale,
        setLocale: (v) => setLocale(v),
      }}
    >
      <ConfigProvider
        locale={handleAntdMessages(locale)}
        form={{ validateMessages }}
        button={{ styles: { icon: { fontSize: 'var(--fa-control-icon-size)' } } }}
        renderEmpty={customizeRenderEmpty}
        theme={{
          algorithm: themeDark ? theme.darkAlgorithm : theme.defaultAlgorithm,
          token: {
            fontFamily: 'var(--s-font-family)',
            fontFamilyCode: 'var(--s-font-family-mono)',
            ...densityTokens,
            borderRadiusSM: 4,
            borderRadius: 4,
            borderRadiusLG: 4,
            colorPrimary: colorPrimary,
            colorBgContainer: themeDark ? 'var(--fa-bg-color)' : '#FFF',
          },
          components: {
            Form: {
              itemMarginBottom: formItemMarginBottom,
            },
            Button: {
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
            Segmented: {
              trackBg: themeDark ? '#000' : '#e1e1e1',
            },
          },
        }}
        // getPopupContainer={(trigger) => (trigger ? trigger.parentElement as HTMLElement : document.body)}
      >
        <AntdApp style={{ height: '100%' }}>
          <IntlProvider messages={handleMessages(locale)} locale={locale.split('_')[0]}>
            {children}
          </IntlProvider>
        </AntdApp>
      </ConfigProvider>
    </LangContext.Provider>
  );
}
