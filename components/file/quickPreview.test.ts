import { afterEach, expect, it, vi } from 'vitest';
import { quickPreviewUrl } from '../../../../../quickPreview';

const options = { filename: '文件 & 报告.docx' };

afterEach(() => {
  vi.unstubAllEnvs();
});

it('浏览器直连阅读器，阅读器使用内网回源地址并保留查询参数', () => {
  vi.stubEnv('VITE_APP_FILE_VIEWER_ENDPOINT', 'https://viewer.example.com/');
  vi.stubEnv('VITE_APP_FILE_VIEWER_ORIGIN', 'http://192.168.5.7:18992/');
  const path = '/api/base/admin/fileSave/previewSample/survey.docx?v=2&tag=a%2Bb';
  const url = new URL(quickPreviewUrl(path, { ...options, compact: true, watermark: '张三' })!);
  expect(url.origin + url.pathname).toBe('https://viewer.example.com/preview');
  expect(Object.fromEntries(url.searchParams)).toEqual({
    url: 'http://192.168.5.7:18992' + path, name: options.filename, mode: 'compact', watermark: '张三',
  });
  const desktop = new URL(quickPreviewUrl(path, { ...options, download: true })!);
  expect(desktop.searchParams.get('download')).toBe('1');
  expect(desktop.searchParams.has('mode')).toBe(false);
});

it('拒绝外部来源和无效配置', () => {
  vi.stubEnv('VITE_APP_FILE_VIEWER_ENDPOINT', 'http://localhost:18080');
  vi.stubEnv('VITE_APP_FILE_VIEWER_ORIGIN', 'http://192.168.1.158:8081');
  for (const path of ['//other.example/a.pdf', 'https://other.example/a.pdf', '/a.pdf#part']) {
    expect(quickPreviewUrl(path, options)).toBeUndefined();
  }
  vi.stubEnv('VITE_APP_FILE_VIEWER_ENDPOINT', '');
  expect(quickPreviewUrl('/a.pdf', options)).toBeUndefined();
});
