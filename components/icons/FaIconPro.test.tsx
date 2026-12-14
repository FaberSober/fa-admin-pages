import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import FaIconPro from './FaIconPro';
import { loadMdiIcons } from './mdi';
import common from './mdi-common.json';

const collection = JSON.parse(readFileSync(new URL('../../../../public/file/icons/mdi.json', import.meta.url), 'utf8'));

afterEach(() => vi.unstubAllGlobals());

describe('FaIconPro 本地图标', () => {
  it('将彩色 SVG 作为独立图片渲染', () => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg"><path fill="#f00" stroke="#0f0"/></svg>';
    const markup = renderToStaticMarkup(<FaIconPro iconSvg={svg} fontSize={16} />);
    expect(markup).toContain('<img');
    expect(markup).toContain(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
    expect(markup).toContain('width:16px;height:16px');
    expect(markup).not.toContain('<svg');
  });

  it('常用集合与安装的 MDI 数据一致，无需请求完整图标库', () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const aliases: Record<string, { parent: string }> = collection.aliases;
    const icons: Record<string, { body: string }> = collection.icons;
    for (const [name, data] of Object.entries(common)) {
      const parent = aliases[name]?.parent ?? name;
      expect(data.body).toBe(icons[parent].body);
      const html = renderToStaticMarkup(<FaIconPro icon={'mdi:' + name} width={24} />);
      expect(html).toContain('width="24"');
    }
    expect(fetch).not.toHaveBeenCalled();
  });

  it('兼容旧菜单和网盘图标', () => {
    for (const icon of ['fa-solid fa-house', 'fas fa-house', 'fa-solid fa-box-archive']) {
      const name = icon.endsWith('house') ? 'home' : 'archive';
      expect(renderToStaticMarkup(<FaIconPro icon={icon} />)).toBe(renderToStaticMarkup(<FaIconPro icon={'mdi:' + name} />));
    }
  });

  it('动态名称从本地完整集合读取，缺失名称不请求公网', async () => {
    const fetch = vi.fn(async () => Response.json(collection));
    vi.stubGlobal('fetch', fetch);
    await loadMdiIcons();
    expect(renderToStaticMarkup(<FaIconPro icon="mdi:thermometer" />)).toContain('<svg');
    expect(renderToStaticMarkup(<FaIconPro icon="mdi:missing-icon-for-offline-check" />)).not.toContain('<svg');
    expect(fetch).toHaveBeenCalledExactlyOnceWith('/file/icons/mdi.json');
  });
});
