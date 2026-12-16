import { DownloadOutlined } from '@ant-design/icons';
import { FaUtils, PageLoading } from '@fa/ui';
import { fileSaveApi } from '@features/fa-admin-pages/services';
import type { Admin } from '@features/fa-admin-pages/types';
import { Button, Empty } from 'antd';
import { type CSSProperties, type ReactNode, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import FaFileView from './FaFileView';
import { previewProvider } from './previewProvider';
import { resolvePreviewMode, type PreviewMode } from './previewMode';
import { isPermissionError, NativeViewer, PreviewWatermark } from './NativeViewer';
import { type FilePreviewKind, isEmbeddedDocument, previewKind } from './previewKind';

interface FilePreviewResource {
  file: Admin.FileSave;
  kind: FilePreviewKind;
  fileUrl: string;
  previewUrl: string;
}

export interface FilePreviewProps {
  fileId: string;
  previewMode?: PreviewMode;
  mode?: 'view' | 'edit';
  watermark?: boolean;
  download?: boolean;
  className?: string;
  style?: CSSProperties;
  toolbarContainer?: HTMLElement | null;
}

function normalizeExtension(file: Admin.FileSave) {
  const ext = file.ext || FaUtils.getExtension(file.originalFilename);
  return ext.replace(/^\./, '').toLowerCase();
}

function resolveResource(file: Admin.FileSave): FilePreviewResource {
  const ext = normalizeExtension(file);
  const fileUrl = fileSaveApi.genLocalGetFile(file.id);

  return {
    file,
    kind: isEmbeddedDocument(ext) ? 'document' : previewKind(ext, file.contentType),
    fileUrl,
    previewUrl: fileSaveApi.genLocalGetFilePreview(file.id),
  };
}

function PreviewSurface({
  children,
  toolbarContainer,
  download,
  resource,
  watermark,
}: {
  children: ReactNode;
  toolbarContainer?: FilePreviewProps['toolbarContainer'];
  download: boolean;
  resource: FilePreviewResource;
  watermark: boolean;
}) {
  const showClientWatermark = watermark && resource.kind !== 'document';

  const downloadButton = download && (
    <Button
      aria-label={`下载 ${resource.file.originalFilename}`}
      icon={<DownloadOutlined />}
      size="small"
      type="link"
      onClick={() => fileSaveApi.openFile(resource.file.id)}
    >
      下载
    </Button>
  );

  return (
    <div className="fa-full fa-flex-column" style={{ minHeight: 0 }}>
      {toolbarContainer &&
        createPortal(
          <>
            <strong title={resource.file.originalFilename} style={{ flex: 1, minWidth: 0, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>
              {resource.file.originalFilename}
            </strong>
            {downloadButton}
          </>,
          toolbarContainer,
        )}
      {toolbarContainer === undefined && download && (
        <div className="fa-flex-row fa-flex-row-end" style={{ flex: '0 0 auto', padding: '0 8px' }}>
          {downloadButton}
        </div>
      )}
      <div className="fa-flex-1" style={{ minHeight: 0, position: 'relative' }}>
        {children}
        {showClientWatermark && <PreviewWatermark />}
      </div>
    </div>
  );
}

function FilePreviewContent({
  previewMode,
  resource,
  watermark,
  download,
  toolbarContainer,
}: {
  previewMode?: PreviewMode;
  toolbarContainer?: FilePreviewProps['toolbarContainer'];
  resource: FilePreviewResource;
  watermark: boolean;
  download: boolean;
}) {
  let content: ReactNode;

  if (resource.kind !== 'document') {
    content = (
      <NativeViewer
        key={resource.file.id}
        kind={resource.kind}
        filename={resource.file.originalFilename}
        fileUrl={resource.fileUrl}
        previewUrl={resource.previewUrl}
        size={resource.file.size}
        attachmentId={resource.file.id}
      />
    );
  } else {
    content = <FaFileView previewMode={previewMode} reloadContainer={toolbarContainer} fileId={resource.file.id} waterMark={watermark} download={download} />;
  }

  return (
    <PreviewSurface toolbarContainer={toolbarContainer} download={download} resource={resource} watermark={watermark}>
      {content}
    </PreviewSurface>
  );
}

export default function FilePreview({
  fileId,
  previewMode,
  mode = 'view',
  watermark = true,
  download = true,
  toolbarContainer,
  className = 'fa-full',
  style,
}: FilePreviewProps) {
  const [resource, setResource] = useState<FilePreviewResource>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setResource(undefined);
    setError(undefined);
    setLoading(true);

    if (!fileId?.trim()) {
      setError('未传入文件');
      setLoading(false);
      return () => {
        active = false;
      };
    }

    fileSaveApi
      .getById(fileId, { signal: controller.signal, headers: { hideErrorMsg: '1' } })
      .then((res) => {
        if (!active) return;
        if (!res.data) {
          setError('文件未找到');
        } else {
          setResource(resolveResource(res.data));
        }
        setLoading(false);
      })
      .catch((requestError) => {
        if (!active) return;
        setError(isPermissionError(requestError) ? '无权查看该文件' : '文件加载失败');
        setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [fileId]);

  if (loading)
    return (
      <div className={className} style={style}>
        <PageLoading />
      </div>
    );
  if (error)
    return (
      <div className={className} style={style}>
        <Empty description={error} />
      </div>
    );
  if (!resource)
    return (
      <div className={className} style={style}>
        <Empty description="文件未找到" />
      </div>
    );
  if (mode === 'edit')
    return (
      <div className={className} style={style}>
        <Empty description="当前版本暂不支持在线编辑" />
      </div>
    );

  return (
    <div className={className} style={style}>
      <FilePreviewContent
        previewMode={previewMode}
        toolbarContainer={toolbarContainer}
        download={download}
        resource={resolvePreviewMode(previewMode ?? 'auto', !!previewProvider) === 'standalone' ? { ...resource, kind: 'document' } : resource}
        watermark={watermark}
      />
    </div>
  );
}
