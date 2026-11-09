import { ApiEffectLayout, ThemeLayout, useQs } from '@fa/ui';
import React, { useState } from 'react';
import { SITE_INFO } from '@/configs';
import AMapLayout from '../amap/AMapLayout';
import ConfigLayout from '../config/ConfigLayout';
import LangLayout from '../lang/LangLayout';
import UserLayout from '../user/UserLayout';
import WebSocketLayout from '../websocket/WebSocketLayout';
import MenuLayout from './MenuLayout';
import EmbedAuthGate from '../embed/EmbedAuthGate';

interface MenuContainerProps {
  renderHeaderExtra?: () => React.ReactNode;
  extra?: () => React.ReactNode;
}

export default function MenuContainer({ renderHeaderExtra, extra }: MenuContainerProps) {
  const search = useQs();
  // 当前容器保持入口模式，内部跳转由 EmbedAuthGate 补回 URL 参数。
  const [embedMode] = useState(search.embed === '1');
  const content = (
    <ThemeLayout colorPrimary={SITE_INFO.PRIMARY_COLOR} initThemeDark={SITE_INFO.THEME === 'dark'}>
      <LangLayout>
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
      </LangLayout>
    </ThemeLayout>
  );
  return embedMode ? <EmbedAuthGate>{content}</EmbedAuthGate> : content;
}
