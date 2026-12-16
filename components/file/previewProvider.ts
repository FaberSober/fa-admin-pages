import type { ComponentType } from 'react';
import type { PreviewStatus } from './previewMode';
import type { SamplePreviewProps } from './SampleFilePreview';

export interface DocumentProps {
  onStatus?: PreviewStatus;
  name: string;
  session: string;
  format: string;
  download: boolean;
  reload: () => void;
}

export interface PdfReaderProps {
  request: (signal: AbortSignal) => Promise<Blob>;
  location?: { page: number; text: string };
  initialPage?: number;
  onPage?: (page: number) => void;
}

export interface PreviewProvider {
  Document: ComponentType<DocumentProps>;
  Sample: ComponentType<SamplePreviewProps>;
  Pdf: ComponentType<PdfReaderProps>;
}

// 只加载扩展声明。实际阅读器、worker 和静态依赖由扩展自身按需加载。
const providers = Object.values(import.meta.glob<PreviewProvider>('/features/*/filePreviewProvider.ts', { eager: true, import: 'default' }));
if (providers.length > 1) throw new Error('文件预览扩展重复，请仅保留一个 filePreviewProvider.ts');
export const previewProvider: PreviewProvider | undefined = providers[0];
