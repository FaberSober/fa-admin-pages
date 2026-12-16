import { describe, expect, it } from 'vitest';
import { isEmbeddedDocument, previewKind } from './previewKind';

describe('文件预览分流', () => {
  it('文件列表识别本地文档格式，保留表格预览', () => {
    for (const ext of ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', '.CSV', 'tsv', 'zip']) {
      expect(isEmbeddedDocument(ext)).toBe(true);
    }
    expect(isEmbeddedDocument('txt')).toBe(false);
  });

  it.each([
    ['image', 'png jpg jpeg webp gif'],
    ['audio', 'wav mp3 flac m4a'],
    ['video', 'mp4 webm'],
    ['text', 'py md txt json log csv html'],
    ['document', 'pdf doc docx xls xlsx ppt pptx zip ofd'],
  ])('%s 扩展名不区分大小写', (kind, extensions) => {
    for (const ext of extensions.split(' ')) {
      expect(previewKind(ext.toUpperCase(), 'application/octet-stream')).toBe(kind);
    }
  });
});
