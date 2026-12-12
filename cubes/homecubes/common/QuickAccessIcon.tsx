import { AppstoreOutlined } from '@ant-design/icons';
import FaIconPro from '@features/fa-admin-pages/components/icons/FaIconPro';
import type { Rbac } from '@/types';
import { type IconColor, iconColorValue } from './quickAccessPreferences';

export default function QuickAccessIcon({ menu, color, size }: {
  menu: Rbac.RbacMenu;
  color?: IconColor;
  size: number;
}) {
  const cssColor = color ? iconColorValue(color) : undefined;
  if (cssColor && menu.iconSvg) {
    const url = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(menu.iconSvg)}")`;
    return <span aria-hidden="true" className="quick-access-icon-mask" style={{ width: size, height: size, backgroundColor: cssColor, maskImage: url }} />;
  }
  if (menu.icon || menu.iconSvg) {
    return <FaIconPro icon={menu.icon} iconSvg={menu.iconSvg} fontSize={size} style={{ color: cssColor, fontSize: size }} />;
  }
  return <AppstoreOutlined style={{ color: cssColor, fontSize: size }} />;
}
