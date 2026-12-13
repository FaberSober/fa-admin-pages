import { message } from 'antd';
import { useRef } from 'react';
import type { Fa } from '@fa/ui';

type addressToPosCallback = (lnglat: Fa.LngLat) => void;
type posToAddressCallback = (ret: { address: string }) => void;

/**
 * @author xu.pengfei
 * @date 2023/4/21 15:36
 */
export default function useAMapGeocoder(): {
  addressToPos: (address: string, callback: addressToPosCallback) => void;
  posToAddress: (lnglat: Fa.LngLat, callback: posToAddressCallback) => void;
} {
  const geocoderRef = useRef<any>();

  function geocoder() {
    if (!window.AMap?.Geocoder) {
      message.warning('高德地图尚未就绪，无法解析地址');
      return;
    }
    geocoderRef.current ??= new window.AMap.Geocoder({ city: '全国' });
    return geocoderRef.current;
  }

  function addressToPos(address: string, callback: addressToPosCallback) {
    if (address === undefined) return;

    geocoder()?.getLocation(address, (status: any, result: any) => {
      if (status === 'complete' && result.info === 'OK') {
        // result中对应详细地理坐标信息
        if (result.geocodes[0]) {
          const location = result.geocodes[0].location;
          callback({ lng: location.lng, lat: location.lat });
        }
      }
    });
  }

  function posToAddress(lnglat: Fa.LngLat, callback: posToAddressCallback) {
    if (lnglat === undefined) return;

    geocoder()?.getAddress([lnglat.lng, lnglat.lat], (status: any, result: any) => {
      if (status === 'complete' && result.info === 'OK') {
        // result为对应的地理位置详细信息
        callback({ address: result.regeocode.formattedAddress });
      }
    });
  }

  return { addressToPos, posToAddress };
}
