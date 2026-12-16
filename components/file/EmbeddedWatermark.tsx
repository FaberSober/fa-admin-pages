import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { PreviewWatermark } from './NativeViewer';

// 阅读器全屏时浏览器只显示当前 Shadow Host，ZIP 成员还可能再嵌一层。
export default function EmbeddedWatermark() {
  const marker = useRef<HTMLSpanElement>(null);
  const [target, setTarget] = useState<ShadowRoot | null>(null);
  useEffect(() => {
    function update() {
      let element = document.fullscreenElement;
      if (!element || !marker.current?.parentElement?.contains(element)) {
        setTarget(null);
        return;
      }
      while (element.shadowRoot?.fullscreenElement) element = element.shadowRoot.fullscreenElement;
      setTarget(element.shadowRoot);
    }
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);
  return (
    <>
      <span hidden ref={marker} />
      {target ? createPortal(<PreviewWatermark />, target) : <PreviewWatermark />}
    </>
  );
}
