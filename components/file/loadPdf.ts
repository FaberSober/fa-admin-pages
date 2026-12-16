import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist';
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

GlobalWorkerOptions.workerSrc = worker;

export function loadPdf(data: ArrayBuffer) {
  return getDocument({
    data,
    cMapUrl: '/fa-pdf/cmaps/',
    standardFontDataUrl: '/fa-pdf/standard_fonts/',
    wasmUrl: '/fa-pdf/wasm/',
    iccUrl: '/fa-pdf/iccs/',
  });
}
