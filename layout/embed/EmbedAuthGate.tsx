import React, { useEffect, useRef, useState } from 'react';
import { Alert } from 'antd';
import { useLocation, useNavigate } from 'react-router-dom';
import { type Fa, PageLoading, useQs } from '@fa/ui';
import { authenticateEmbed } from './authenticateEmbed';

/** 先使用现有 token 登录，再加载原有后台容器。 */
export default function EmbedAuthGate({ children, embedMode = true }: Fa.BaseChildProps & { embedMode?: boolean }) {
  const search = useQs();
  const [token] = useState(() => typeof search.token === 'string' ? search.token : undefined);
  const [themeParams] = useState(() => ({
    theme: typeof search.theme === 'string' && /^(light|dark)$/.test(search.theme) ? search.theme : undefined,
    themeColor: typeof search.themeColor === 'string' && /^[0-9a-f]{6}$/i.test(search.themeColor) ? search.themeColor : undefined,
  }));
  const login = useRef<Promise<void> | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    // StrictMode 重复执行 effect 时复用本次登录请求。
    login.current ??= authenticateEmbed(token);
    login.current.then(() => { if (active) setReady(true); }).catch(() => {
      if (active) setError('访问凭证无效或服务暂不可用，请使用完整链接重试');
    });
    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    if (!ready) return;
    const params = new URLSearchParams(location.search);
    if (embedMode) {
      params.set('embed', '1');
    }
    if (themeParams.theme) params.set('theme', themeParams.theme);
    if (themeParams.themeColor) params.set('themeColor', themeParams.themeColor);
    params.delete('token');
    const nextSearch = params.toString() ? `?${params}` : '';
    if (nextSearch !== location.search) {
      navigate({ pathname: location.pathname, search: nextSearch, hash: location.hash }, { replace: true });
    }
  }, [ready, location.pathname, location.search, location.hash, navigate, themeParams, embedMode]);

  if (error) return <Alert type="error" showIcon title="页面无法访问" description={error} />;
  if (!ready) return <PageLoading />;
  return <>{children}</>;
}
