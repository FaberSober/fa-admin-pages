import { type FilePreviewResource, PageLoading } from '@fa/ui';
import { fileSaveApi } from '@features/fa-admin-pages/services';
import { Button, Empty } from 'antd';
import { Suspense, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import EmbeddedWatermark from './EmbeddedWatermark';
import FaFileUrlView from './FaFileUrlView';
import { NativeViewer, PreviewWatermark } from './NativeViewer';
import { previewError } from './previewError';
import { previewRoute, resolvePreviewMode, type PreviewMode, type PreviewStatus } from './previewMode';

import { previewProvider } from './previewProvider';
const EmbeddedFileViewer = previewProvider?.Document;

export interface FaFileViewProps {
  fileId: string;
  previewMode?: PreviewMode;
  onStatus?: PreviewStatus;
  waterMark?: boolean;
  download?: boolean;
  reloadContainer?: HTMLElement | null;
  loadResource?: (id: string, signal: AbortSignal) => Promise<FilePreviewResource>;
}

export default function FaFileView(props: FaFileViewProps) {
  const mode = resolvePreviewMode(props.previewMode ?? 'auto', !!previewProvider);
  if (mode === 'embedded' && !previewProvider) return <Empty description="当前项目未安装本地阅读器" />;
  return <FileSession key={[props.fileId, mode].join(':')} {...props} previewMode={mode} />;
}

function FileSession({ fileId, waterMark = true, download = true, reloadContainer, loadResource, previewMode = 'auto', onStatus }: FaFileViewProps) {
  const [resource, setResource] = useState<FilePreviewResource>();
  const { kind, session } = resource ? previewRoute(resource, previewMode) : { kind: 'document' as const, session: undefined };
  const [requestError, setError] = useState<string>();
  const error = requestError || (resource && previewMode === 'embedded' && !session && kind === 'document' ? '本地预览不支持该格式或未获得授权' : undefined);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setResource(undefined);
    setError(undefined);
    if (!fileId?.trim()) {
      setError('未传入文件');
      return;
    }

    const request = loadResource
      ? loadResource(fileId, controller.signal)
      : fileSaveApi.getPreviewResource(fileId, { signal: controller.signal, headers: { hideErrorMsg: '1' } });
    request
      .then((data) => {
        if (active) setResource(data);
      })
      .catch((cause: unknown) => {
        if (active) setError(previewError(cause, '获取文件预览资源失败，请稍后重试'));
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [fileId, reload, loadResource]);

  useEffect(() => {
    onStatus?.(error ? 'error' : 'loading', resource?.size);
  }, [error, resource, onStatus]);

  const reloadButton = (
    <Button size="small" onClick={() => setReload((value) => value + 1)}>
      重新加载预览
    </Button>
  );
  return (
    <div className="fa-full fa-flex-column">
      {reloadContainer === undefined ? <div className="fa-p8">{reloadButton}</div> : reloadContainer && createPortal(reloadButton, reloadContainer)}
      <div className="fa-flex-1" style={{ minHeight: 0, position: 'relative' }}>
        {error ? (
          <Empty description={error} />
        ) : resource && session && EmbeddedFileViewer ? (
          <Suspense fallback={<PageLoading />}>
            <EmbeddedFileViewer
              key={session}
              onStatus={onStatus}
              session={session}
              name={resource.filename}
              format={resource.embeddedSession ? (resource.ext || resource.filename.split('.').pop() || '').toLowerCase() : 'pdf'}
              download={download && resource.downloadAllowed}
              reload={() => setReload((value) => value + 1)}
            />
            {waterMark && <EmbeddedWatermark />}
          </Suspense>
        ) : resource && kind !== 'document' ? (
          <>
            <NativeViewer
              onStatus={onStatus}
              key={resource.previewUrl}
              kind={kind}
              filename={resource.filename}
              fileUrl={resource.previewUrl}
              size={resource.size}
            />
            {waterMark && <PreviewWatermark />}
          </>
        ) : resource ? (
          <FaFileUrlView
            onStatus={onStatus}
            filename={resource.filename}
            url={resource.previewUrl}
            watermark={resource.watermarkText}
            download={download && resource.downloadAllowed}
          />
        ) : (
          <PageLoading />
        )}
      </div>
    </div>
  );
}
