import { FileViewer, type FileSource } from '@fa/file-viewer/viewer';
import { useEffect, useState } from 'react';
import { embeddedSource } from './embeddedSource';
import { loadPdf } from './loadPdf';
import type { SamplePreviewProps } from './SampleFilePreview';

// 只读取随管理端发布的公开样例。业务附件仍使用 FilePreview 的授权会话。
export default function SampleReader({ file, name, dark, download, mode, zoom, page }: SamplePreviewProps) {
  const [source, setSource] = useState<FileSource>();
  const [failed, setFailed] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    setFailed(false);
    async function open() {
      const response = await fetch('/file/preview/' + encodeURIComponent(file), { signal });
      if (!response.ok || response.headers.get('content-type')?.includes('text/html')) throw Error('未找到示例文件');
      const blob = await response.blob();
      const ext = file.split('.').pop() || '';
      const result = await embeddedSource(blob.slice(0, blob.size, 'application/octet-stream'), name, ext, signal, false, loadPdf);
      if (!signal.aborted) setSource(result);
    }
    open().catch(() => {
      if (!signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [file, name, attempt]);
  if (failed) return <FileViewer dark={dark} status="alert" message="示例加载失败" retry={() => retry((n) => n + 1)} />;
  if (source?.kind === 'pdf') {
    return <FileViewer key={[mode, page, zoom].join('-')} dark={dark} source={{ ...source, viewer: { mode, initialPage: page, zoom } }} />;
  }
  return <FileViewer dark={dark} source={source?.kind === 'media' ? { ...source, allowDownload: download } : source} />;
}
