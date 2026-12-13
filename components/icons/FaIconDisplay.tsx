import { PictureOutlined } from '@ant-design/icons';
import fileSaveApi from '../../services/base/admin/fileSave';
import { useState } from 'react';
import FaIconPro from './FaIconPro';

export type FaIconValue =
  | { type: 'builtin' | 'svg'; value: string; color?: string }
  | { type: 'image'; value: string };

interface Props {
  value?: FaIconValue | null;
  size?: number;
}

export default function FaIconDisplay({ value, size = 16 }: Props) {
  const [failed, setFailed] = useState<string>();
  if (!value?.value) return null;
  const style = { width: size, height: size, flexShrink: 0, verticalAlign: 'middle' };
  if (value.type === 'image') {
    if (failed === value.value) return <PictureOutlined style={{ fontSize: size }} />;
    return <img alt="" src={fileSaveApi.genLocalGetFile(value.value)} style={{ ...style, objectFit: 'contain' }}
      onError={() => setFailed(value.value)} />;
  }
  if (value.type === 'builtin') return <FaIconPro icon={value.value} fontSize={size} style={{ ...style, color: value.color }} />;
  if (!value.color) return <FaIconPro iconSvg={value.value} fontSize={size} style={style} />;
  const mask = `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(value.value)}") center / contain no-repeat`;
  return <span style={{ ...style, display: 'inline-block', backgroundColor: value.color, mask, WebkitMask: mask }} />;
}
