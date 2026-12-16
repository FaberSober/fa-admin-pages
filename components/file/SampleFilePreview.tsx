import type { PreviewStatus } from './previewMode';
import { PageLoading } from '@fa/ui';
import { Empty } from 'antd';
import { Suspense } from 'react';
import EmbeddedWatermark from './EmbeddedWatermark';

import { previewProvider } from './previewProvider';

export interface SamplePreviewProps {
  file: string;
  onStatus?: PreviewStatus;
  name: string;
  dark: boolean;
  watermark: boolean;
  download: boolean;
  mode: 'full' | 'compact';
  zoom: 'width' | 'page' | number;
  page: number;
}

export default function SampleFilePreview(props: SamplePreviewProps) {
  const SampleReader = previewProvider?.Sample;
  if (!SampleReader) return <Empty description="当前项目未安装本地阅读器" />;
  return (
    <Suspense fallback={<PageLoading />}>
      <SampleReader key={props.file} {...props} />
      {props.watermark && <EmbeddedWatermark />}
    </Suspense>
  );
}
