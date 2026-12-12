import { describe, expect, it } from 'vitest';
import { parsePreferences, readIconColors } from './quickAccessPreferences';

describe('常用模块配色配置', () => {
  it('读取旧版菜单列表并使用默认配色', () => {
    expect(parsePreferences(['menu-1', 'menu-2'])).toEqual({
      ids: ['menu-1', 'menu-2'],
      iconColors: {},
    });
  });

  it('按菜单 ID 保留各自的配色和列表顺序', () => {
    const data = { ids: ['menu-2', 'menu-1'], iconColors: { 'menu-1': 'blue', 'menu-2': 'red' } };
    expect(parsePreferences(JSON.parse(JSON.stringify(data)))).toEqual(data);
  });

  it('过滤已移除菜单和无效颜色', () => {
    expect(readIconColors(['menu-1', 'menu-2'], {
      'menu-1': 'green',
      'menu-2': 'toString',
      'menu-3': 'red',
    })).toEqual({ 'menu-1': 'green' });
  });
});
