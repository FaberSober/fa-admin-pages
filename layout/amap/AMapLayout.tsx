import { type ReactNode, useContext, useEffect, useState } from 'react';
import { Alert, Spin } from 'antd';
import { ConfigLayoutContext } from '../config/context/ConfigLayoutContext';

const key = import.meta.env.VITE_APP_AMAP_KEY?.trim();
const timeout = 10000;
let loading: Promise<void> | undefined;

function loadSDK() {
  if (window.AMap?.Map) return Promise.resolve();
  if (loading) return loading;

  loading = new Promise<void>((resolve, reject) => {
    window._AMapSecurityConfig = { securityJsCode: import.meta.env.VITE_APP_AMAP_KEY_SECRET };
    const callback = '__faAMapLoaded_' + Date.now();
    const script = document.createElement('script');
    const timer = window.setTimeout(() => finish('高德地图加载超时'), timeout);
    function finish(error?: string) {
      window.clearTimeout(timer);
      Reflect.deleteProperty(window, callback);
      script.onerror = null;
      if (error) {
        script.remove();
        loading = undefined;
        reject(new Error(error));
      } else {
        resolve();
      }
    }
    Reflect.set(window, callback, (err?: unknown) => finish(err || !window.AMap?.Map ? '高德地图初始化失败' : undefined));
    script.src = `https://webapi.amap.com/maps?callback=${callback}&v=2.0&key=${encodeURIComponent(key)}`;
    script.onerror = () => finish('高德地图加载失败');
    document.head.appendChild(script);
  });
  return loading;
}

const basic = ['AMap.Geocoder', 'AMap.AutoComplete', 'AMap.MapType'];
const routing = ['AMap.PlaceSearch', 'AMap.Driving', 'AMap.MapType'];

export default function AMapLayout({ children, route = false }: { children: ReactNode; route?: boolean }) {
  const { systemConfig } = useContext(ConfigLayoutContext);
  const disabled = systemConfig.offline ? '离线模式无法使用高德地图' : !key || /^x+$/i.test(key) ? '未配置高德地图 Key' : '';
  const [status, setStatus] = useState('loading');

  useEffect(() => {
    if (disabled) return;
    let active = true;
    setStatus('loading');
    const timer = window.setTimeout(() => {
      active = false;
      setStatus('高德地图插件加载超时');
    }, timeout * 2);
    function finish(result: string) {
      window.clearTimeout(timer);
      if (active) setStatus(result);
    }
    loadSDK().then(() => {
      if (active) window.AMap.plugin(route ? routing : basic, () => finish('ready'));
    }).catch((error: Error) => finish(error.message));
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [disabled, route]);

  if (disabled) return <Alert type="warning" message={disabled} />;
  if (status === 'loading') return <Spin />;
  if (status !== 'ready') return <Alert type="error" message={status} />;
  return <>{children}</>;
}
