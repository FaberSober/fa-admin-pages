import { FaCipher, type FilePreviewResource } from '@fa/ui';
import ConfigLayoutContext from '@features/fa-admin-pages/layout/config/context/ConfigLayoutContext';
import UserLayoutContext from '@features/fa-admin-pages/layout/user/context/UserLayoutContext';
import { Empty } from 'antd';
import { CSSProperties, useContext } from 'react';

export type FaFileUrlViewProps = (
  | { url: string; filename: string; resource?: never; entry?: never }
  | { resource: FilePreviewResource; entry: string | null; url?: never; filename?: never }
) & {
  waterMark?: boolean;
  style?: CSSProperties;
};

/**
 * @author xu.pengfei
 * @date 2024/9/11 21:26
 */
export default function FaFileUrlView(props: FaFileUrlViewProps) {
  const { waterMark = true, style } = props;
  const url = props.resource?.previewUrl ?? props.url;
  const filename = props.resource ? props.resource.filename : props.filename;
  const { systemConfig } = useContext(ConfigLayoutContext);
  const { user } = useContext(UserLayoutContext);

  if (props.entry) {
    return <iframe title={filename} referrerPolicy="no-referrer" src={props.entry} className="fa-full fa-iframe" style={{ border: 'none', ...style }} />;
  }
  if (url === undefined) return <Empty description="未传入文件" />;

  const serviceUrl = systemConfig.kkFileViewUrl?.trim();
  if (!serviceUrl) return <Empty description="请先配置 kkFileView 服务地址" />;

  const previewUrl = new URL(url, window.location.origin);
  previewUrl.searchParams.set('fullfilename', filename);
  if (waterMark) {
    previewUrl.searchParams.set('watermarkTxt', user.name + '/' + user.username);
  }
  const kkUrl = `${serviceUrl.replace(/\/$/, '')}/onlinePreview?url=${encodeURIComponent(FaCipher.encryptByBase64(previewUrl.toString()))}`;
  return <iframe title={filename} referrerPolicy="no-referrer" src={kkUrl} className="fa-full fa-iframe" style={{ border: 'none', ...style }} />;
}
