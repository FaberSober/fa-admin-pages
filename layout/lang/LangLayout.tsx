import { type ComponentType, type PropsWithChildren, useEffect, useState } from 'react';
import { type Fa } from '@fa/ui';
import { IntlProvider } from 'react-intl';
import zhCNMessage from '@/lang/zh_CN';
import enUSMessage from '@/lang/en_US';
import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';
import LangContext from './context/LangContext';

dayjs.locale('zh-cn');

// react-intl 解析到 React 19 类型，管理端仍使用 React 18。
const AppIntlProvider = IntlProvider as unknown as ComponentType<PropsWithChildren<{
  locale: string;
  messages: typeof zhCNMessage | typeof enUSMessage;
}>>;

export default function LangLayout({ children }: Fa.BaseChildProps) {
  const [locale, setLocale] = useState('zh_CN');
  const isEnglish = locale === 'en_US';

  useEffect(() => {
    dayjs.locale(isEnglish ? 'en' : 'zh-cn');
  }, [isEnglish]);

  return (
    <LangContext.Provider value={{ locale, setLocale }}>
      <AppIntlProvider locale={locale.split('_')[0]} messages={isEnglish ? enUSMessage : zhCNMessage}>
        {children}
      </AppIntlProvider>
    </LangContext.Provider>
  );
}
