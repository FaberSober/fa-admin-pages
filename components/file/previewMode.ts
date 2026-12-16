import type { FilePreviewResource } from '@fa/ui';
import { previewKind } from './previewKind';

export type PreviewMode = 'auto' | 'embedded' | 'standalone';
export type PreviewSession = FilePreviewResource & { pdfSession?: string; embeddedSession?: string; readerConfigured?: boolean };
export type PreviewStatus = (state: 'loading' | 'ready' | 'error' | 'frame', size?: number) => void;

// “embedded” 旧协议是内嵌优先，仍可回退。严格模式必须隔离两边的授权。
export const modeHeader = { auto: 'embedded', embedded: 'local', standalone: 'standalone' } as const;

export function previewRoute(resource: PreviewSession, mode: PreviewMode) {
  const ext = resource.ext || resource.filename.split('.').pop() || '';
  return {
    kind: mode === 'standalone' ? 'document' : previewKind(ext, resource.contentType),
    session: mode === 'standalone' ? undefined : resource.embeddedSession || resource.pdfSession,
    reader: mode !== 'embedded' && !!resource.readerHandle,
  };
}

export function resolvePreviewMode(mode: PreviewMode, hasProvider: boolean): PreviewMode {
  return mode === 'auto' && !hasProvider ? 'standalone' : mode;
}
