import { BaseApi, type Fa, type FilePreviewResource, getToken, getTnCorpId, getTnTenantId, fileSaveApi as sharedFileSaveApi } from '@fa/ui';
import type { AxiosRequestConfig } from 'axios';
import { trim } from 'lodash';
import { GATE_APP } from '@/configs';
import type { Admin } from '@/types';

const serviceModule = 'fileSave';

export interface PreviewArchiveIndex {
  revision: string;
  entries: { path: string; size: number; reason?: string }[];
}

function previewConfig(session: string, signal: AbortSignal) {
  return { signal, headers: { 'X-Preview-Session': session, hideErrorMsg: '1' } };
}

class FileSaveApi extends BaseApi<Admin.FileSave, string> {
  previewSample = async (key: string, mode: 'local' | 'standalone', signal: AbortSignal) => {
    const context = () => JSON.stringify([getToken(), getTnCorpId(), getTnTenantId()]);
    const initial = context();
    const { data } = await this.post<FilePreviewResource>(
      'previewSample',
      {},
      {
        params: { key },
        signal,
        headers: { 'X-Preview-Mode': mode, hideErrorMsg: '1' },
      },
    );
    if (signal.aborted || context() !== initial) throw new Error('登录或租户已切换');
    return data;
  };

  previewArchive = async (session: string, signal: AbortSignal) =>
    (await this.get<PreviewArchiveIndex>('getPreviewArchive', undefined, previewConfig(session, signal))).data;

  previewMember = (session: string, revision: string, index: number, signal: AbortSignal) =>
    this.getBlob('getPreviewMember', { revision, index }, previewConfig(session, signal));

  previewDocument = (session: string, sheet: boolean, signal: AbortSignal) =>
    this.getBlob(sheet ? 'getPreviewSheet' : 'getPreviewPdf', undefined, previewConfig(session, signal));

  openReader = sharedFileSaveApi.openReader;
  getPreviewResource = sharedFileSaveApi.getPreviewResource;

  getById = (id: string, config?: AxiosRequestConfig): Promise<Fa.Ret<Admin.FileSave>> => this.get(`getById/${id}`, undefined, config);

  uploadIcon = (file: File): Promise<Fa.Ret<Admin.FileSave>> => this.postFile('uploadIcon', file);

  uploadFile = (file: any, callback?: (progressEvent: any) => void): Promise<Fa.Ret<Admin.FileSave>> =>
    this.postFile('upload', file, { onUploadProgress: callback });

  uploadFromUrl = (params: { url: string }): Promise<Fa.Ret<Admin.FileSave>> => this.post('uploadFromUrl', params);

  genLocalGetFile = (fileId: string) => this.getUrl(`getFile/${trim(fileId)}`);

  genLocalGetFilePreview = (fileId: string) => this.getUrl(`getFilePreview/${trim(fileId)}`);

  /** 文件字符获取 */
  getFileStr = (fileId: string, config?: AxiosRequestConfig): Promise<Fa.Ret<string>> => this.get(`getFileStr/${fileId}`, undefined, config);

  openFile = (fileId: string) => window.open(this.genLocalGetFile(fileId), '_blank');
}

export default new FileSaveApi(GATE_APP.admin, serviceModule);
