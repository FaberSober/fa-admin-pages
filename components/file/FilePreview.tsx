import { DownloadOutlined } from '@ant-design/icons';
import { FaUtils, PageLoading } from '@fa/ui';
import { fileSaveApi } from '@features/fa-admin-pages/services';
import type { Admin } from '@features/fa-admin-pages/types';
import { Button, Empty } from 'antd';
import { type CSSProperties, type ReactNode, useEffect, useState } from 'react';
import FaFileView from './FaFileView';
import { isPermissionError, NativeViewer, PreviewWatermark } from './NativeViewer';
import { type FilePreviewKind, previewKind } from './previewKind';

interface FilePreviewResource {
  file: Admin.FileSave;
  kind: FilePreviewKind;
  fileUrl: string;
  previewUrl: string;
}

export interface FilePreviewProps {
  fileId: string;
  mode?: 'view' | 'edit';
  watermark?: boolean;
  download?: boolean;
  className?: string;
  style?: CSSProperties;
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
    kind: previewKind(ext, file.contentType),
    fileUrl,
    previewUrl: fileSaveApi.genLocalGetFilePreview(file.id),
  };
}

function PreviewSurface({
  children,
  download,
  resource,
  watermark,
}: {
  children: ReactNode;
  download: boolean;
  resource: FilePreviewResource;
  watermark: boolean;
}) {
  const showClientWatermark = watermark && resource.kind !== 'document';

  return (
    <div className="fa-full fa-flex-column" style={{ minHeight: 0 }}>
      {download && (
        <div className="fa-flex-row fa-flex-row-end" style={{ flex: '0 0 auto', padding: '0 8px' }}>
          <Button
            aria-label={`下载 ${resource.file.originalFilename}`}
            icon={<DownloadOutlined />}
            size="small"
            type="link"
            onClick={() => fileSaveApi.openFile(resource.file.id)}
          >
            下载
          </Button>
        </div>
      )}
      <div className="fa-flex-1" style={{ minHeight: 0, position: 'relative' }}>
        {children}
        {showClientWatermark && <PreviewWatermark />}
      </div>
    </div>
  );
}

function FilePreviewContent({ resource, watermark, download }: { resource: FilePreviewResource; watermark: boolean; download: boolean }) {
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
    content = <FaFileView fileId={resource.file.id} waterMark={watermark} download={download} />;
  }

  return (
    <PreviewSurface download={download} resource={resource} watermark={watermark}>
      {content}
    </PreviewSurface>
  );
}

export default function FilePreview({ fileId, mode = 'view', watermark = true, download = true, className = 'fa-full', style }: FilePreviewProps) {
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
      <FilePreviewContent download={download} resource={resource} watermark={watermark} />
    </div>
  );
}
