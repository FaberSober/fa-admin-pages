import { expect, it } from 'vitest';
import { modeHeader, previewRoute, resolvePreviewMode } from './previewMode';

const file = { fileId: 'a', filename: 'a.pdf', downloadAllowed: true, previewUrl: '/p', downloadUrl: '/d', pdfSession: 'pdf', readerHandle: 'external' };

it('自动模式兼容旧协议，内嵌优先', () => {
  expect(modeHeader.auto).toBe('embedded');
  expect(previewRoute(file, 'auto').session).toBe('pdf');
  expect(previewRoute({ ...file, embeddedSession: 'sheet' }, 'auto').session).toBe('sheet');
});
it('强制本地时不会回退到独立服务', () => {
  expect(modeHeader.embedded).toBe('local');
  expect(previewRoute({ ...file, pdfSession: undefined }, 'embedded').reader).toBe(false);
});
it.each(['png', 'pdf', 'csv', 'mp4', 'zip'])('独立模式绕过原生和内嵌阅读器 %s', (ext) => {
  expect(previewRoute({ ...file, ext, embeddedSession: 'x' }, 'standalone')).toEqual({ kind: 'document', session: undefined, reader: true });
});

it('纯独立项目的自动模式只申请独立会话，有扩展时保留内嵌优先', () => {
  expect(modeHeader[resolvePreviewMode('auto', false)]).toBe('standalone');
  expect(resolvePreviewMode('auto', true)).toBe('auto');
  expect(resolvePreviewMode('standalone', true)).toBe('standalone');
  expect(resolvePreviewMode('embedded', false)).toBe('embedded');
});
