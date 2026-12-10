import { ThemeLayoutContext } from '@fa/ui';
import { useCallback, useContext, useEffect, useRef } from 'react';
import druidTheme from './theme.css?inline';

const themeVariables = ['--fa-bg-color', '--fa-bg-color1', '--fa-bg-color2', '--fa-text-color', '--fa-border-color', '--fa-text-color-selected'];

/**
 * @author xu.pengfei
 * @date 2022/10/17
 */
export default function Druid() {
  const { themeDark } = useContext(ThemeLayoutContext);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const syncTheme = useCallback(() => {
    const frame = iframeRef.current;
    const doc = frame?.contentDocument;
    if (!frame || !doc?.head || !new URL(doc.URL).pathname.startsWith('/druid/') || doc.getElementById('root')) return;

    if (!doc.getElementById('fa-druid-theme')) {
      const style = doc.createElement('style');
      style.id = 'fa-druid-theme';
      style.textContent = druidTheme;
      doc.head.append(style);
    }

    const parentStyles = getComputedStyle(frame);
    for (const variable of themeVariables) {
      doc.documentElement.style.setProperty(variable, parentStyles.getPropertyValue(variable));
    }
    doc.documentElement.toggleAttribute('data-fa-druid-dark', themeDark);
  }, [themeDark]);

  useEffect(syncTheme, [syncTheme]);

  return (
    <iframe
      ref={iframeRef}
      title="数据库监控"
      src="/druid/login.html"
      onLoad={syncTheme}
      className="fa-full-content"
      style={{ width: '100%', height: '100%', border: 'none', margin: 0 }}
    />
  );
}
