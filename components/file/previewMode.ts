import type { FilePreviewResource } from '@fa/ui';
import { previewKind } from './previewKind';

export type PreviewMode = 'auto' | 'embedded' | 'standalone';
export type PreviewStatus = (state: 'loading' | 'ready' | 'error' | 'frame', size?: number) => void;

export function previewRoute(resource: FilePreviewResource, mode: PreviewMode) {
  const ext = resource.ext || resource.filename.split('.').pop() || '';
  return {
    kind: mode === 'standalone' ? 'document' : previewKind(ext, resource.contentType),
    session: mode === 'standalone' ? undefined : resource.embeddedSession || resource.pdfSession,
  };
}

export function resolvePreviewMode(mode: PreviewMode, hasProvider: boolean): PreviewMode {
  return mode === 'auto' && !hasProvider ? 'standalone' : mode;
}
