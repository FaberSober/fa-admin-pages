import { PageLoading } from '@fa/ui';
import { lazy, Suspense } from 'react';
import EmbeddedWatermark from './EmbeddedWatermark';

const SampleReader = lazy(() => import('./SampleReader'));

export interface SamplePreviewProps {
  file: string;
  name: string;
  dark: boolean;
  watermark: boolean;
  download: boolean;
  mode: 'full' | 'compact';
  zoom: 'width' | 'page' | number;
  page: number;
}

export default function SampleFilePreview(props: SamplePreviewProps) {
  return (
    <Suspense fallback={<PageLoading />}>
      <SampleReader key={props.file} {...props} />
      {props.watermark && <EmbeddedWatermark />}
    </Suspense>
  );
}
