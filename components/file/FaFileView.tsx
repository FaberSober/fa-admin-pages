import { type FilePreviewResource, PageLoading } from '@fa/ui';
import { fileSaveApi } from '@features/fa-admin-pages/services';
import { Button, Empty } from 'antd';
import { lazy, Suspense, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import EmbeddedWatermark from './EmbeddedWatermark';
import FaFileUrlView from './FaFileUrlView';
import { NativeViewer, PreviewWatermark } from './NativeViewer';
import { previewKind } from './previewKind';

const EmbeddedFileViewer = lazy(() => import('./EmbeddedFileViewer'));

type PreviewSession = FilePreviewResource & { pdfSession?: string; embeddedSession?: string };

export interface FaFileViewProps {
  fileId: string;
  waterMark?: boolean;
  download?: boolean;
  reloadContainer?: HTMLElement | null;
  loadResource?: (id: string, signal: AbortSignal) => Promise<FilePreviewResource>;
}

export default function FaFileView(props: FaFileViewProps) {
  return <FileSession key={props.fileId} {...props} />;
}

function FileSession({ fileId, waterMark = true, download = true, reloadContainer, loadResource }: FaFileViewProps) {
  const [resource, setResource] = useState<PreviewSession>();
  const kind = resource ? previewKind(resource.ext || resource.filename.split('.').pop() || '', resource.contentType) : 'document';
  const session = resource?.embeddedSession || resource?.pdfSession;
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
      ? loadResource(fileId, controller.signal)
      : fileSaveApi.getPreviewResource(fileId, { signal: controller.signal, headers: { hideErrorMsg: '1', 'X-Preview-Mode': 'embedded' } });
    request
      .then((data) => {
        if (active) setResource(data);
      })
      .catch(() => {
        if (active) setError('文件预览加载失败，请重新加载或重新登录');
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [fileId, reload, loadResource]);

  useEffect(() => {
    if (!resource || session || kind !== 'document') return;
    const controller = new AbortController();
    setEntry(undefined);
    setError(undefined);
    if (!resource.readerHandle) {
      setError('未获取到预览授权，请检查文件格式、大小、权限或阅读器连接');
      return;
    }
    fileSaveApi.openReader(resource, controller.signal, !download)
      .then((url) => {
        if (!controller.signal.aborted) setEntry(url);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError('预览失败，请重新加载或稍后重试');
      });
    return () => controller.abort();
  }, [resource, download, kind, session]);

  const reloadButton = <Button size="small" onClick={() => setReload(value => value + 1)}>重新加载预览</Button>;
  return (
    <div className="fa-full fa-flex-column">
      {reloadContainer === undefined
        ? <div className="fa-p8">{reloadButton}</div>
        : reloadContainer && createPortal(reloadButton, reloadContainer)}
      <div className="fa-flex-1" style={{ minHeight: 0, position: 'relative' }}>
        {error ? <Empty description={error} /> : resource && session ? (
          <Suspense fallback={<PageLoading />}>
            <EmbeddedFileViewer
              key={session}
              session={session}
              name={resource.filename}
              format={resource.embeddedSession ? (resource.ext || resource.filename.split('.').pop() || '').toLowerCase() : 'pdf'}
              download={download && resource.downloadAllowed}
              reload={() => setReload(value => value + 1)}
            />
            {waterMark && <EmbeddedWatermark />}
          </Suspense>
        ) : resource && kind !== 'document' ? (
          <>
            <NativeViewer key={resource.previewUrl} kind={kind} filename={resource.filename} fileUrl={resource.previewUrl} size={resource.size} />
            {waterMark && <PreviewWatermark />}
          </>
        ) : resource && entry !== undefined ? (
          <FaFileUrlView key={resource.previewUrl} filename={resource.filename} url={entry} />
        ) : <PageLoading />}
      </div>
    </div>
  );
}
