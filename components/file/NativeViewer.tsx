import type { PreviewStatus } from './previewMode';
import { PageLoading } from '@fa/ui';
import UserLayoutContext from '@features/fa-admin-pages/layout/user/context/UserLayoutContext';
import { fileSaveApi } from '@features/fa-admin-pages/services';
import { Empty, Image } from 'antd';
import { useContext, useEffect, useState } from 'react';
import type { FilePreviewKind } from './previewKind';

const MAX_TEXT_FILE_SIZE = 5 * 1024 * 1024;

interface NativePreviewProps {
  kind: FilePreviewKind;
  onStatus?: PreviewStatus;
  filename: string;
  fileUrl: string;
  previewUrl?: string;
  size?: number;
  attachmentId?: string;
}

export function NativeViewer({ kind, filename, fileUrl, previewUrl, size, attachmentId, onStatus }: NativePreviewProps) {
  const [failed, setFailed] = useState(false);
  if (failed) return <Empty description="文件加载失败或浏览器不支持该格式，请重新加载或下载查看" />;
  if (kind === 'text') return <TextViewer url={fileUrl} size={size} attachmentId={attachmentId} onStatus={onStatus} />;

  if (kind === 'image') {
    return (
      <div className="fa-full fa-flex-row fa-flex-row-center" style={{ overflow: 'auto' }}>
        <Image
          src={previewUrl || fileUrl}
          alt={filename}
          onLoad={() => onStatus?.('ready')}
          onError={() => {
            setFailed(true);
            onStatus?.('error');
          }}
          style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }}
          preview={{ src: fileUrl }}
        />
      </div>
    );
  }

  if (kind === 'video') {
    return (
      <div className="fa-full fa-flex-row fa-flex-row-center" style={{ overflow: 'hidden' }}>
        <video
          src={fileUrl}
          onLoadedMetadata={() => onStatus?.('ready')}
          controls
          playsInline
          onError={() => {
            setFailed(true);
            onStatus?.('error');
          }}
          style={{ maxWidth: '100%', maxHeight: '100%' }}
        >
          当前浏览器不支持视频播放
        </video>
      </div>
    );
  }

  return (
    <div className="fa-full fa-flex-row fa-flex-row-center" style={{ overflow: 'hidden' }}>
      <audio
        src={fileUrl}
        onLoadedMetadata={() => onStatus?.('ready')}
        controls
        onError={() => {
          setFailed(true);
          onStatus?.('error');
        }}
      >
        当前浏览器不支持音频播放
      </audio>
    </div>
  );
}

export function PreviewWatermark() {
  const { user } = useContext(UserLayoutContext);
  const text = `${user.name}/${user.username}`;

  return (
    <div
      aria-hidden="true"
      style={{
        bottom: 0,
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gridTemplateRows: 'repeat(3, 1fr)',
        left: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        position: 'absolute',
        right: 0,
        top: 0,
        userSelect: 'none',
        zIndex: 1,
      }}
    >
      {Array.from({ length: 9 }, (_, index) => (
        <span
          key={index}
          style={{
            alignSelf: 'center',
            color: 'var(--ant-color-text)',
            opacity: 0.16,
            fontSize: 14,
            justifySelf: 'center',
            transform: 'rotate(-28deg)',
            whiteSpace: 'nowrap',
          }}
        >
          {text}
        </span>
      ))}
    </div>
  );
}

async function readSessionText(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal, referrerPolicy: 'no-referrer' });
  if (!response.ok || Number(response.headers.get('content-length')) > MAX_TEXT_FILE_SIZE) {
    throw new Error('文本读取失败');
  }
  return response.text();
}

function TextViewer({ url, size, attachmentId, onStatus }: { url: string; size?: number; attachmentId?: string; onStatus?: PreviewStatus }) {
  const [content, setContent] = useState<string>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setContent(undefined);
    setError(undefined);
    setLoading(true);

    if (Number(size) > MAX_TEXT_FILE_SIZE) {
      setLoading(false);
      setError('仅支持预览 5 MiB 以内的文本文件');
      return () => {
        active = false;
      };
    }

    const request = attachmentId
      ? fileSaveApi.getFileStr(attachmentId, { signal: controller.signal, headers: { hideErrorMsg: '1' } }).then((res) => res.data)
      : readSessionText(url, controller.signal);
    request
      .then((text) => {
        if (!active) return;
        setContent(text || '');
        setLoading(false);
      })
      .catch((requestError) => {
        if (!active) return;
        setError(isPermissionError(requestError) ? '无权查看该文件' : '文本文件过大或读取失败');
        setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [url, size, attachmentId]);

  useEffect(() => {
    if (!loading) onStatus?.(error ? 'error' : 'ready');
  }, [loading, error, onStatus]);
  if (loading) return <PageLoading />;
  if (error) return <Empty description={error} />;

  return (
    <pre
      className="fa-full"
      style={{
        boxSizing: 'border-box',
        margin: 0,
        overflow: 'auto',
        padding: 16,
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
      }}
    >
      {content}
    </pre>
  );
}

export function isPermissionError(error: unknown) {
  const status = (error as { response?: { status?: number } })?.response?.status;
  return status === 401 || status === 403;
}
