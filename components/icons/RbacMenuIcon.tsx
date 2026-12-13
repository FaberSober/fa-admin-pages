import FaIconDisplay, { type FaIconValue } from './FaIconDisplay';

interface MenuIcon {
  icon?: string | null;
  iconConfig?: FaIconValue | null;
}

export function menuIconValue(menu?: MenuIcon): FaIconValue | null {
  return menu?.iconConfig ?? (menu?.icon ? { type: 'builtin', value: menu.icon } : null);
}

export default function RbacMenuIcon({ menu, size, color }: { menu: MenuIcon; size?: number; color?: string }) {
  const value = menuIconValue(menu);
  if (!value) return null;
  return <FaIconDisplay value={color && value.type !== 'image' ? { ...value, color } : value} size={size} />;
}
