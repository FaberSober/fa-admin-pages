import type { FileSource } from '@fa/file-viewer/viewer';
import type { PDFDocumentLoadingTask } from 'pdfjs-dist';

const mediaTypes: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  mp4: 'video/mp4',
  webm: 'video/webm',
};

export function memberFormat(path: string) {
  const ext = path.split('.').pop()?.toLowerCase() || '';
  return /^(docx?|pptx?)$/.test(ext) ? 'pdf' : ext;
}

// 成员按后端允许的扩展名渲染，不能将错误响应当作工作簿或文本展示。
export async function embeddedSource(
  blob: Blob,
  name: string,
  format: string,
  signal: AbortSignal,
  allowDownload: boolean,
  loadPdf: (data: ArrayBuffer) => PDFDocumentLoadingTask,
): Promise<FileSource> {
  signal.throwIfAborted();
  if (!blob.size || !['application/octet-stream', 'application/pdf'].includes(blob.type.split(';')[0])) throw Error('文件读取失败');
  if (format === 'pdf') {
    const data = await blob.arrayBuffer();
    signal.throwIfAborted();
    const task = loadPdf(data);
    signal.addEventListener('abort', () => void task.destroy(), { once: true });
    return { kind: 'pdf', name, doc: await task.promise, viewer: { mode: 'full', zoom: 'page', initialPage: 1 } };
  }
  if (/^(xlsx?|csv|tsv)$/.test(format)) return { kind: 'sheet', name, data: await blob.arrayBuffer() };
  if (Object.hasOwn(mediaTypes, format)) {
    const type = mediaTypes[format];
    const src = URL.createObjectURL(blob.slice(0, blob.size, type));
    signal.addEventListener('abort', () => URL.revokeObjectURL(src), { once: true });
    if (type.startsWith('image/')) return { kind: 'image', name, src };
    return { kind: 'media', format: type.startsWith('audio/') ? 'audio' : 'video', name, src, allowDownload };
  }
  return { kind: 'text', name, text: await blob.text() };
}
