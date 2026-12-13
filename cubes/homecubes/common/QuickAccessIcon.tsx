import { AppstoreOutlined } from '@ant-design/icons';
import RbacMenuIcon from '@features/fa-admin-pages/components/icons/RbacMenuIcon';
import type { Rbac } from '@/types';
import { type IconColor, iconColorValue } from './quickAccessPreferences';

export default function QuickAccessIcon({ menu, color, size }: {
  menu: Rbac.RbacMenu;
  color?: IconColor;
  size: number;
}) {
  const cssColor = color ? iconColorValue(color) : undefined;
  if (menu.iconConfig || menu.icon) {
    return <RbacMenuIcon menu={menu} size={size} color={cssColor} />;
  }
  return <AppstoreOutlined style={{ color: cssColor, fontSize: size }} />;
}
