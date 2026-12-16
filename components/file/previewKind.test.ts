import { previewProvider } from './previewProvider';
import { describe, expect, it } from 'vitest';
import { previewKind, supportsPreview } from './previewKind';

describe('文件预览分流', () => {
  it.each([
    ['image', 'png jpg jpeg webp gif'],
    ['audio', 'wav mp3 flac m4a'],
    ['video', 'mp4 webm'],
    ['text', 'py md txt json log csv html'],
    ['document', 'pdf doc docx xls xlsx ppt pptx zip ofd'],
  ])('%s 扩展名不区分大小写', (kind, extensions) => {
    for (const ext of extensions.split(' ')) {
      expect(supportsPreview(ext)).toBe(kind !== 'document' || (!!previewProvider && ext !== 'ofd'));
      expect(supportsPreview(ext, 'handle')).toBe(true);
      expect(previewKind(ext.toUpperCase(), 'application/octet-stream')).toBe(kind);
    }
  });

  it('不显示未知文件预览入口', () => {
    expect(supportsPreview('exe')).toBe(false);
    expect(supportsPreview('')).toBe(false);
  });
});
