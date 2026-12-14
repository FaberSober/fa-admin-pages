import { type FilePreviewResource, PageLoading } from '@fa/ui';
import { fileSaveApi } from '@features/fa-admin-pages/services';
import { Button, Empty, Space } from 'antd';
import { useEffect, useState } from 'react';
import FaFileUrlView from './FaFileUrlView';

export interface FaFileViewProps {
  fileId: string;
  waterMark?: boolean;
  download?: boolean;
}

export default function FaFileView(props: FaFileViewProps) {
  return <FileSession key={props.fileId} {...props} />;
}

function FileSession({ fileId, waterMark = true, download = true }: FaFileViewProps) {
  const [resource, setResource] = useState<FilePreviewResource>();
  const [entry, setEntry] = useState<string | null>();
  const [legacy, setLegacy] = useState(false);
  const [error, setError] = useState<string>();
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setResource(undefined);
    setEntry(undefined);
    setLegacy(false);
    setError(undefined);
    if (!fileId?.trim()) {
      setError('未传入文件');
      return;
    }

    fileSaveApi.getPreviewResource(fileId, { signal: controller.signal, headers: { hideErrorMsg: '1' } })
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
  }, [fileId, reload]);

  useEffect(() => {
    if (!resource) return;
    const controller = new AbortController();
    setEntry(undefined);
    setError(undefined);
    if (!waterMark || !download) {
      setEntry(null);
      return;
    }
    fileSaveApi.openReader(resource, controller.signal, legacy)
      .then((url) => {
        if (!controller.signal.aborted) setEntry(url);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(legacy ? '无法切换旧版预览，请重新加载' : '阅读授权失败，请重新加载');
      });
    return () => controller.abort();
  }, [resource, legacy, waterMark, download]);

  return (
    <div className="fa-full fa-flex-column">
      <Space className="fa-p8">
        <Button size="small" onClick={() => setReload((value) => value + 1)}>重新加载预览</Button>
        {resource && entry && !legacy && <Button size="small" onClick={() => setLegacy(true)}>切换旧版预览</Button>}
      </Space>
      <div className="fa-flex-1" style={{ minHeight: 0 }}>
        {error ? <Empty description={error} /> : resource && entry !== undefined ? (
          <FaFileUrlView key={resource.previewUrl} resource={resource} entry={entry} waterMark={waterMark} />
        ) : <PageLoading />}
      </div>
    </div>
  );
}
