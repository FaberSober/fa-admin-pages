import { type FilePreviewResource, PageLoading } from '@fa/ui';
import { fileSaveApi } from '@features/fa-admin-pages/services';
import { Button, Empty } from 'antd';
import { useEffect, useState } from 'react';
import FaFileUrlView from './FaFileUrlView';

export interface FaFileViewProps {
  fileId: string;
  waterMark?: boolean;
  download?: boolean;
  loadResource?: (id: string, signal: AbortSignal) => Promise<FilePreviewResource>;
}

export default function FaFileView(props: FaFileViewProps) {
  return <FileSession key={props.fileId} {...props} />;
}

function FileSession({ fileId, download = true, loadResource }: FaFileViewProps) {
  const [resource, setResource] = useState<FilePreviewResource>();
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
      : fileSaveApi.getPreviewResource(fileId, { signal: controller.signal, headers: { hideErrorMsg: '1' } });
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
    if (!resource) return;
    const controller = new AbortController();
    setEntry(undefined);
    setError(undefined);
    if (!resource.readerHandle) {
      setError('当前文件暂不支持在线预览');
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
  }, [resource, download]);

  return (
    <div className="fa-full fa-flex-column">
      <div className="fa-p8">
        <Button size="small" onClick={() => setReload((value) => value + 1)}>重新加载预览</Button>
      </div>
      <div className="fa-flex-1" style={{ minHeight: 0 }}>
        {error ? <Empty description={error} /> : resource && entry !== undefined ? (
          <FaFileUrlView key={resource.previewUrl} filename={resource.filename} url={entry} />
        ) : <PageLoading />}
      </div>
    </div>
  );
}
