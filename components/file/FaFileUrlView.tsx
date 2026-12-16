import { Empty } from 'antd';
import type { CSSProperties } from 'react';
import type { PreviewStatus } from './previewMode';
import { quickPreviewUrl } from '../../../../../quickPreview';

export interface FaFileUrlViewProps {
  url: string;
  download?: boolean;
  watermark?: string;
  onStatus?: PreviewStatus;
  filename: string;
  style?: CSSProperties;
}

export default function FaFileUrlView({ url, download, watermark, filename, style, onStatus }: FaFileUrlViewProps) {
  const src = quickPreviewUrl(url, { filename, download, watermark });
  if (!src) return <Empty description="请检查快速预览服务地址和文件回源地址" />;

  return (
    <iframe
      onLoad={() => onStatus?.('frame')}
      onError={() => onStatus?.('error')}
      title={filename}
      referrerPolicy="no-referrer"
      src={src}
      className="fa-full fa-iframe"
      style={{ border: 'none', ...style }}
    />
  );
}
