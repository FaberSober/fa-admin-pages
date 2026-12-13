import { Icon, type IconProps } from '@iconify/react/offline';
import { useEffect, useState } from 'react';
import common from './mdi-common.json';
import { isMdiLoaded, loadMdiIcons } from './mdi';

export interface FaIconProProps extends Omit<IconProps, 'icon'> {
  icon?: string;
  iconSvg?: string | null;
}

// 兼容已有菜单和初始化 SQL 中的旧图标值。
const legacyIcons: Record<string, string> = {
  'box-archive': 'archive', computer: 'desktop-classic', cubes: 'cube-outline', gear: 'cog', gears: 'cogs',
  house: 'home', rocket: 'rocket', table: 'table', user: 'account', users: 'account-group',
};

/**
 * @author xu.pengfei
 * @date 2026-03-09 14:31:15
 */
export default function FaIconPro({ icon, iconSvg, ...props }: FaIconProProps) {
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
  const legacyName = /^(?:fa-solid|fa-regular|fas|far) fa-([a-z0-9-]+)$/.exec(icon)?.[1];
  const name = legacyName ? 'mdi:' + (legacyIcons[legacyName] ?? 'help-circle-outline') : icon;
  if (!name.startsWith('mdi:')) return null;
  const key = name.slice(4);
  if (Object.hasOwn(common, key)) {
    return <Icon icon={common[key as keyof typeof common]} fontSize="18px" {...props} />;
  }
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(key)) return null;
  if (isMdiLoaded()) return <Icon icon={name} fontSize="18px" {...props} />;
  return <DynamicIcon key={key} icon={name} fontSize="18px" {...props} />;
}

function DynamicIcon({ icon, ...props }: IconProps & { icon: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    loadMdiIcons().then(() => {
      if (active) setReady(true);
    }).catch((error) => {
      if (active) console.error('本地图标加载失败', error);
    });
    return () => { active = false; };
  }, []);
  return <Icon icon={ready ? icon : common['help-circle-outline']} {...props} />;
}
