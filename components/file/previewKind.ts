import { previewProvider } from './previewProvider';

const IMAGE_EXTENSIONS = new Set(['png', 'jpg', 'jpeg', 'ico', 'bmp', 'gif', 'svg', 'webp']);
const VIDEO_EXTENSIONS = new Set(['mp4', 'webm', 'ogg', 'mov', 'm4v']);
const AUDIO_EXTENSIONS = new Set(['mp3', 'wav', 'flac', 'aac', 'm4a']);
const TEXT_EXTENSIONS = new Set([
  'txt',
  'log',
  'csv',
  'json',
  'xml',
  'md',
  'yaml',
  'yml',
  'sql',
  'js',
  'jsx',
  'ts',
  'tsx',
  'java',
  'kt',
  'go',
  'py',
  'rb',
  'php',
  'html',
  'css',
  'scss',
  'less',
  'sh',
  'bat',
  'conf',
  'properties',
  'c',
  'cpp',
  'h',
  'rs',
  'vue',
  'ini',
  'toml',
]);

export type FilePreviewKind = 'image' | 'video' | 'audio' | 'text' | 'document';

export function previewKind(extension: string, mime?: string): FilePreviewKind {
  const ext = extension.replace(/^\./, '').toLowerCase();
  const contentType = mime?.toLowerCase() || '';

  if (IMAGE_EXTENSIONS.has(ext) || contentType.startsWith('image/')) return 'image';
  if (VIDEO_EXTENSIONS.has(ext) || contentType.startsWith('video/')) return 'video';
  if (AUDIO_EXTENSIONS.has(ext) || contentType.startsWith('audio/')) return 'audio';
  if (TEXT_EXTENSIONS.has(ext) || contentType.startsWith('text/') || contentType.includes('json')) return 'text';
  return 'document';
}

// 目录行没有阅读会话。这里只决定入口是否显示，打开后仍由后台签发预览授权。
export function isEmbeddedDocument(extension: string) {
  return /^(pdf|docx?|pptx?|xlsx?|csv|tsv|zip)$/i.test(extension.replace(/^\./, ''));
}

export function supportsPreview(extension: string, readerHandle?: string) {
  return previewKind(extension) !== 'document' || (!!previewProvider && isEmbeddedDocument(extension)) || !!readerHandle;
}
