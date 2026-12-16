import { expect, it } from 'vitest';
import { previewRoute, resolvePreviewMode } from './previewMode';

const file = { fileId: 'a', filename: 'a.pdf', downloadAllowed: true, previewUrl: '/p', downloadUrl: '/d', pdfSession: 'pdf' };

it('自动模式内嵌优先', () => {
  expect(previewRoute(file, 'auto').session).toBe('pdf');
  expect(previewRoute({ ...file, embeddedSession: 'sheet' }, 'auto').session).toBe('sheet');
});
it.each(['png', 'pdf', 'csv', 'mp4', 'zip'])('独立模式绕过原生和内嵌阅读器 %s', (ext) => {
  expect(previewRoute({ ...file, ext, embeddedSession: 'x' }, 'standalone')).toEqual({ kind: 'document', session: undefined });
});

it('纯独立项目的自动模式使用快速预览，有扩展时保留内嵌优先', () => {
  expect(resolvePreviewMode('auto', false)).toBe('standalone');
  expect(resolvePreviewMode('auto', true)).toBe('auto');
  expect(resolvePreviewMode('standalone', true)).toBe('standalone');
  expect(resolvePreviewMode('embedded', false)).toBe('embedded');
});
