import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import RbacMenuIcon, { menuIconValue } from './RbacMenuIcon';
import FaIconDisplay from './FaIconDisplay';
import { readIconImage } from './iconFile';

vi.mock('../../services/base/admin/fileSave', () => ({
  default: { genLocalGetFile: (id: string) => '/file/' + id },
}));
vi.mock('@fa/icons', () => ({ FaIcon: () => null }));

describe('通用图标', () => {
  it('菜单优先展示配置，兼容旧标识，图片不受快捷入口颜色影响', () => {
    const menu = { icon: 'mdi:home', iconConfig: { type: 'image' as const, value: '123' } };
    expect(menuIconValue({ icon: menu.icon })).toEqual({ type: 'builtin', value: menu.icon });
    expect(menuIconValue({ icon: '', iconConfig: null })).toBeNull();
    const markup = renderToStaticMarkup(<RbacMenuIcon menu={menu} color="#123456" />);
    expect(markup).toContain('/file/123');
    expect(markup).not.toContain('#123456');
  });

  it('清空后不显示图标', () => {
    expect(renderToStaticMarkup(<FaIconDisplay value={null} />)).toBe('');
  });

  it('SVG 只在指定颜色时使用蒙版', () => {
    const svg = { type: 'svg' as const, value: '<svg xmlns="http://www.w3.org/2000/svg"/>' };
    expect(renderToStaticMarkup(<FaIconDisplay value={svg} />)).toContain('<img');
    const colored = renderToStaticMarkup(<FaIconDisplay value={{ ...svg, color: '#123456' }} />);
    expect(colored).toContain('mask:');
    expect(colored).toContain('background-color:#123456');
  });

  it('按文件 ID 显示图片', () => {
    const html = renderToStaticMarkup(<FaIconDisplay value={{ type: 'image', value: '123' }} size={24} />);
    expect(html).toContain('/file/123');
    expect(html).toContain('object-fit:contain');
  });

  it('在解码前拒绝超限、伪装和动画图片', async () => {
    await expect(readIconImage(new File([new Uint8Array(102401)], 'a.png'))).rejects.toThrow('100 KB');
    await expect(readIconImage(new File(['<svg/>'], 'a.png'))).rejects.toThrow('扩展名');
    await expect(readIconImage(new File(['RIFF0000WEBPANIM0000'], 'a.webp'))).rejects.toThrow('动态图片');
  });
});
