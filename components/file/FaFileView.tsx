import { type FilePreviewResource, PageLoading } from '@fa/ui';
import { fileSaveApi } from '@features/fa-admin-pages/services';
import { Button, Empty } from 'antd';
import { Suspense, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import EmbeddedWatermark from './EmbeddedWatermark';
import FaFileUrlView from './FaFileUrlView';
import { NativeViewer, PreviewWatermark } from './NativeViewer';
import { previewError } from './previewError';
import { modeHeader, previewRoute, resolvePreviewMode, type PreviewMode, type PreviewSession, type PreviewStatus } from './previewMode';

import { previewProvider } from './previewProvider';
const EmbeddedFileViewer = previewProvider?.Document;

export interface FaFileViewProps {
  fileId: string;
  previewMode?: PreviewMode;
  onStatus?: PreviewStatus;
  waterMark?: boolean;
  download?: boolean;
  reloadContainer?: HTMLElement | null;
  loadResource?: (id: string, signal: AbortSignal, mode: (typeof modeHeader)[PreviewMode]) => Promise<FilePreviewResource>;
}

export default function FaFileView(props: FaFileViewProps) {
  const mode = resolvePreviewMode(props.previewMode ?? 'auto', !!previewProvider);
  if (mode === 'embedded' && !previewProvider) return <Empty description="当前项目未安装本地阅读器" />;
  return <FileSession key={[props.fileId, mode].join(':')} {...props} previewMode={mode} />;
}

function FileSession({ fileId, waterMark = true, download = true, reloadContainer, loadResource, previewMode = 'auto', onStatus }: FaFileViewProps) {
  const [resource, setResource] = useState<PreviewSession>();
  const { kind, session, reader } = resource ? previewRoute(resource, previewMode) : { kind: 'document' as const, session: undefined, reader: false };
  const [entry, setEntry] = useState<string>();
  const [error, setError] = useState<string>();
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setResource(undefined);
    setEntry(undefined);
    setError(undefined);
    if (!fileId?.trim()) {
      setError('未传入文件');
      return;
    }

    const request = loadResource
      ? loadResource(fileId, controller.signal, modeHeader[previewMode])
      : fileSaveApi.getPreviewResource(fileId, { signal: controller.signal, headers: { hideErrorMsg: '1', 'X-Preview-Mode': modeHeader[previewMode] } });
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
  }, [fileId, reload, loadResource, previewMode]);

  useEffect(() => {
    if (!resource || session || kind !== 'document') return;
    const controller = new AbortController();
    setEntry(undefined);
    setError(undefined);
    if (!reader) {
      if (previewMode === 'standalone' && resource.readerConfigured === false) {
        setError('独立服务未配置或配置无效，请检查后台 FA_FILE_READER_ENDPOINT、FA_FILE_READER_ORIGIN、FA_FILE_READER_APP_ID 和 FA_FILE_READER_APP_KEY');
        return;
      }
      if (previewMode === 'embedded') {
        setError('本地预览不支持该格式或未获得授权');
        return;
      }
      setError('未获取到预览授权，请检查文件格式、大小、权限或阅读器连接');
      return;
    }
    onStatus?.('loading', resource.size);
    fileSaveApi
      .openReader(resource, controller.signal, !download)
      .then((url) => {
        if (!controller.signal.aborted) setEntry(url);
      })
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) setError(previewError(cause, '独立预览服务启动失败，请稍后重试'));
      });
    return () => controller.abort();
  }, [resource, download, kind, session, reader, previewMode, onStatus]);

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
        ) : resource && entry !== undefined ? (
          <FaFileUrlView onStatus={onStatus} key={entry} filename={resource.filename} url={entry} />
        ) : (
          <PageLoading />
        )}
      </div>
    </div>
  );
}
