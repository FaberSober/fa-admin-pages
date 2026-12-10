import { FaIcon } from '@fa/icons';
import { Icon as OnlineIcon, type IconProps } from '@iconify/react';
import { Icon as OfflineIcon } from '@iconify/react/offline';
import React, { useContext } from 'react';
import ConfigLayoutContext from '../../layout/config/context/ConfigLayoutContext';

export interface FaIconProProps extends Omit<IconProps, 'icon'> {
  icon?: string;
  iconSvg?: string | null;
}

/**
 * @author xu.pengfei
 * @date 2026-03-09 14:31:15
 */
export default function FaIconPro({ icon, iconSvg, ...props }: FaIconProProps) {
  const { systemConfig } = useContext(ConfigLayoutContext);
  if (iconSvg) {
    const { className, fontSize = '18px', width, height, style } = props;
    return (
      <img
        alt=""
        className={className}
        src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(iconSvg)}`}
        style={{ width: width ?? fontSize, height: height ?? fontSize, objectFit: 'contain', ...style }}
      />
    );
  }
  if (!icon) return null;
  if (icon.startsWith('mdi:')) {
    const Icon = systemConfig?.offline === false ? OnlineIcon : OfflineIcon;
    return <Icon icon={icon} fontSize='18px' className='' {...props} />
  }
  return (
    <FaIcon icon={icon} {...props} />
  );
}
