import { Empty } from 'antd';
import type { CSSProperties } from 'react';

export interface FaFileUrlViewProps {
  url: string;
  filename: string;
  style?: CSSProperties;
}

export default function FaFileUrlView({ url, filename, style }: FaFileUrlViewProps) {
  const isReader = /^\/view\/[a-zA-Z0-9_-]{16,128}$/.test(url);
  if (!isReader && url !== '/plugins/pdfjs/test.pdf') return <Empty description="请通过文件授权入口预览" />;

  return <iframe title={filename} referrerPolicy="no-referrer" src={url} className="fa-full fa-iframe" style={{ border: 'none', ...style }} />;
}
