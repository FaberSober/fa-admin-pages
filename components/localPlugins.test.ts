import { afterEach, expect, it, vi } from 'vitest';
import { highlightCode, loadHls, loadVideoJs } from './localPlugins';

class Resource {
  href = '';
  src = '';
  setAttribute = vi.fn();
  remove = vi.fn();
  onload = vi.fn();
  onerror = vi.fn();
}

function setup() {
  class Link extends Resource {}
  const nodes: Resource[] = [];
  const querySelector = vi.fn();
  const highlightAll = vi.fn();
  vi.stubGlobal('HTMLLinkElement', Link);
  vi.stubGlobal('window', { Prism: { highlightAll }, videojs: vi.fn(), Hls: vi.fn() });
  vi.stubGlobal('document', {
    querySelector,
    createElement: (tag: string) => tag === 'link' ? new Link() : new Resource(),
    head: { appendChild: (node: Resource) => nodes.push(node) },
  });
  return { nodes, querySelector, highlightAll };
}

afterEach(() => vi.unstubAllGlobals());

it('并发播放器共享资源，普通视频不加载 HLS', async () => {
  const { nodes } = setup();
  const players = Promise.all([loadVideoJs(), loadVideoJs()]);
  expect(nodes.map(node => node.href || node.src)).toEqual([
    '/plugins/videojs/8.3.0/video-js.min.css',
    '/plugins/videojs/8.3.0/video.min.js',
  ]);
  nodes.forEach(node => node.onload());
  expect(await players).toEqual([window.videojs, window.videojs]);
});

it('HLS 加载失败后可重试', async () => {
  const { nodes } = setup();
  const first = loadHls();
  expect(nodes[0].src).toBe('/plugins/hls/hls.js@1.1.4/hls.min.js');
  nodes[0].onerror();
  await expect(first).rejects.toThrow('加载失败');
  const retry = loadHls();
  nodes[1].onload();
  expect(await retry).toBeDefined();
});

it('仅有代码时加载 Prism，后续高亮复用资源', async () => {
  const { nodes, querySelector, highlightAll } = setup();
  await highlightCode();
  expect(nodes).toHaveLength(0);
  querySelector.mockReturnValue({});
  const pending = highlightCode();
  expect(nodes).toHaveLength(2);
  expect(highlightAll).not.toHaveBeenCalled();
  nodes.forEach(node => node.onload());
  await pending;
  await highlightCode();
  expect(nodes).toHaveLength(2);
  expect(highlightAll).toHaveBeenCalledTimes(2);
});
