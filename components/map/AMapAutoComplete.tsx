import React, { type CSSProperties, useEffect, useRef } from 'react';
import AMapLayout from '@features/fa-admin-pages/layout/amap/AMapLayout';
import type { Fa } from '@fa/ui';
import { message } from 'antd';

export interface AMapAutoCompleteProps {
  onSelect?: (lnglat: Fa.LngLat, address?: string) => void;
  style?: CSSProperties;
}

/**
 * @author xu.pengfei
 * @date 2023/4/21 14:29
 */
export default function AMapAutoComplete(props: AMapAutoCompleteProps) {
  return <AMapLayout><SearchInput {...props} /></AMapLayout>;
}

function SearchInput({ onSelect, style }: AMapAutoCompleteProps) {
  const input = useRef<HTMLInputElement>(null);
  const select = useRef(onSelect);
  useEffect(() => { select.current = onSelect; }, [onSelect]);

  useEffect(() => {
    const autocomplete = new window.AMap.AutoComplete({ input: input.current });
    function handleSelect({ poi }: { poi: { name: string; location?: Fa.LngLat } }) {
      if (poi.location?.lng == null || poi.location.lat == null) {
        message.error('该位置没有坐标信息，请选择其他位置');
        return;
      }
      select.current?.({ lng: poi.location.lng, lat: poi.location.lat }, poi.name);
    }
    autocomplete.on('select', handleSelect);
    return () => {
      autocomplete.off('select', handleSelect);
      autocomplete.close?.();
    };
  }, []);

  return (
    <div style={{ position: 'relative', ...style }}>
      <input type="text" ref={input} className="fa-input-amap-search" placeholder="请输入地址进行搜索" />
    </div>
  );
}
