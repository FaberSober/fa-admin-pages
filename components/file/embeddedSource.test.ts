import { describe, expect, it, vi } from 'vitest';
import { embeddedSource, memberFormat } from './embeddedSource';

const file = () => new Blob(['preview'], { type: 'application/octet-stream' });

describe('内嵌预览数据源', () => {
  it('按成员名区分转换后的 Office 和交互表格', async () => {
    expect(memberFormat('dir/说明.DOCX')).toBe('pdf');
    expect(memberFormat('demo.ppt')).toBe('pdf');
    for (const ext of ['xls', 'xlsx', 'csv', 'tsv']) {
      const source = await embeddedSource(file(), 'sheet.' + ext, memberFormat('sheet.' + ext), new AbortController().signal, true, vi.fn());
      expect(source.kind).toBe('sheet');
    }
  });

  it('切换成员时销毁 PDF 任务并释放媒体地址', async () => {
    const controller = new AbortController();
    const destroy = vi.fn();
    const load = vi.fn().mockReturnValue({ promise: Promise.resolve({}), destroy });
    await embeddedSource(file(), 'demo.doc', 'pdf', controller.signal, false, load);
    const source = await embeddedSource(file(), 'sample.mp3', 'mp3', controller.signal, false, load);
    expect(source).toMatchObject({ kind: 'media', format: 'audio', allowDownload: false });
    const revoke = vi.spyOn(URL, 'revokeObjectURL');
    controller.abort();
    expect(destroy).toHaveBeenCalledOnce();
    expect(revoke).toHaveBeenCalledOnce();
    revoke.mockRestore();
    await expect(embeddedSource(file(), 'demo.pdf', 'pdf', controller.signal, false, load)).rejects.toThrow();
    expect(load).toHaveBeenCalledOnce();
  });

  it('拒绝无内容或鉴权错误响应', async () => {
    for (const blob of [new Blob([]), new Blob(['{}'], { type: 'application/json' })]) {
      await expect(embeddedSource(blob, 'a.md', 'md', new AbortController().signal, true, vi.fn())).rejects.toThrow();
    }
  });
});
