import { ApiEffectLayout, ThemeLayout, useQs } from '@fa/ui';
import React, { useState } from 'react';
import { SITE_INFO } from '@/configs';
import AMapLayout from '../amap/AMapLayout';
import ConfigLayout from '../config/ConfigLayout';
import AntdThemeLayout from '../theme/AntdThemeLayout';
import LangLayout from '../lang/LangLayout';
import UserLayout from '../user/UserLayout';
import WebSocketLayout from '../websocket/WebSocketLayout';
import MenuLayout from './MenuLayout';
import PageDensityLayout from './PageDensityLayout';
import EmbedAuthGate from '../embed/EmbedAuthGate';

interface MenuContainerProps {
  renderHeaderExtra?: () => React.ReactNode;
  extra?: () => React.ReactNode;
}

export default function MenuContainer({ renderHeaderExtra, extra }: MenuContainerProps) {
  const search = useQs();
  // 当前容器保持入口模式，内部跳转由 EmbedAuthGate 补回 URL 参数。
  const [embedMode] = useState(search.embed === '1');
  const [tokenEntry] = useState(typeof search.token === 'string' && search.token.length > 0);
  const [entryTheme] = useState(() => {
    const color = typeof search.themeColor === 'string' && /^[0-9a-f]{6}$/i.test(search.themeColor) ? `#${search.themeColor}` : undefined;
    const dark = search.theme === 'dark' ? true : search.theme === 'light' ? false : undefined;
    return { color, dark };
  });
  const content = (
    <ThemeLayout colorPrimary={SITE_INFO.PRIMARY_COLOR} initThemeDark={SITE_INFO.THEME === 'dark'} overrideColorPrimary={entryTheme.color} overrideThemeDark={entryTheme.dark}>
      <PageDensityLayout>
        <LangLayout>
          <AntdThemeLayout>
            <ApiEffectLayout>
              <ConfigLayout>
                <UserLayout>
                  <WebSocketLayout>
                    <AMapLayout>
                      <MenuLayout embedMode={embedMode} renderHeaderExtra={renderHeaderExtra} renderContentExtra={extra} />
                    </AMapLayout>
                  </WebSocketLayout>
                </UserLayout>
              </ConfigLayout>
            </ApiEffectLayout>
          </AntdThemeLayout>
        </LangLayout>
      </PageDensityLayout>
    </ThemeLayout>
  );
  return embedMode || tokenEntry || entryTheme.color !== undefined || entryTheme.dark !== undefined
    ? <EmbedAuthGate embedMode={embedMode}>{content}</EmbedAuthGate>
    : content;
}
