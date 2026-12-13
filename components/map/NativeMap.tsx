import { type CSSProperties, type ReactNode, createContext, useContext, useEffect, useRef, useState } from 'react';

type Point = [number, number];
type ClickEvent = { lnglat: { lng: number; lat: number } };
type NativeMap = {
  setCenter(point: Point): void;
  panTo(point: Point): void;
  addControl(control: unknown): void;
  add(marker: unknown): void;
  remove(marker: unknown): void;
  on(event: 'click', callback: (event: ClickEvent) => void): void;
  destroy(): void;
};
const MapContext = createContext<NativeMap | null>(null);

interface MapProps {
  children?: ReactNode;
  style?: CSSProperties;
  center?: Point;
  onClick?: (event: ClickEvent) => void;
  onReady?: (map: NativeMap) => void;
  control?: 'RT' | 'RB' | 'LB';
}

export function Map({ children, style, center, onClick, onReady, control }: MapProps) {
  const node = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<NativeMap>();
  const handlers = useRef({ onClick, onReady });
  useEffect(() => {
    handlers.current = { onClick, onReady };
  }, [onClick, onReady]);

  useEffect(() => {
    const instance: NativeMap = new window.AMap.Map(node.current);
    instance.on('click', event => handlers.current.onClick?.(event));
    if (control) {
      instance.addControl(new window.AMap.MapType({
        position: control,
        offset: new window.AMap.Pixel(10, control === 'RB' ? 110 : 10),
      }));
    }
    setMap(instance);
    handlers.current.onReady?.(instance);
    return () => instance.destroy();
  }, [control]);

  const [lng, lat] = center ?? [];
  useEffect(() => {
    if (lng !== undefined && lat !== undefined) map?.setCenter([lng, lat]);
  }, [map, lng, lat]);

  return (
    <>
      <div ref={node} style={{ width: '100%', height: '100%', ...style }} />
      {map && <MapContext.Provider value={map}>{children}</MapContext.Provider>}
    </>
  );
}

interface MarkerProps {
  position: Point;
  title?: string;
  label?: { content: string; direction: 'top' };
  onClick?: () => void;
}

export function Marker({ position: [lng, lat], title, label, onClick }: MarkerProps) {
  const map = useContext(MapContext);
  const click = useRef(onClick);
  useEffect(() => { click.current = onClick; }, [onClick]);
  const content = label?.content;
  useEffect(() => {
    if (!map) return;
    const marker = new window.AMap.Marker({
      position: [lng, lat],
      title,
      label: content ? { content, direction: 'top' } : undefined,
    });
    const handleClick = () => click.current?.();
    marker.on('click', handleClick);
    map.add(marker);
    return () => {
      marker.off('click', handleClick);
      map.remove(marker);
    };
  }, [map, lng, lat, title, content]);
  return null;
}
