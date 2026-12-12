export const iconPalette = {
  blue: '湖蓝',
  sky: '天蓝',
  cyan: '海青',
  teal: '松石',
  green: '翡翠',
  sage: '鼠尾草',
  olive: '橄榄',
  gold: '麦金',
  amber: '琥珀',
  coral: '珊瑚',
  red: '朱红',
  rose: '玫瑰',
  plum: '莓紫',
  violet: '藤紫',
  indigo: '靛蓝',
  slate: '雾灰',
} as const;

export type IconColor = keyof typeof iconPalette;
export function iconColorValue(color: IconColor) {
  return `var(--quick-access-${color})`;
}

export type IconColors = Partial<Record<string, IconColor>>;

export interface QuickAccessPreferences {
  ids: string[];
  iconColors: IconColors;
}

export function readIconColors(ids: string[], value: unknown): IconColors {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const colors = value as Record<string, unknown>;
  return Object.fromEntries(ids.flatMap((id) => {
    const color = colors[id];
    return typeof color === 'string' && Object.hasOwn(iconPalette, color) ? [[id, color as IconColor]] : [];
  }));
}

export function parsePreferences(value: unknown): QuickAccessPreferences {
  const data = Array.isArray(value) ? { ids: value } : value as Partial<QuickAccessPreferences> | null;
  if (!Array.isArray(data?.ids) || !data.ids.every((id) => typeof id === 'string')) {
    throw new Error('常用入口配置格式错误');
  }
  return { ids: data.ids, iconColors: readIconColors(data.ids, 'iconColors' in data ? data.iconColors : undefined) };
}
