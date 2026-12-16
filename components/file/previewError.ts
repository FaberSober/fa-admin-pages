import { isAxiosError } from 'axios';

export function previewError(error: unknown, fallback: string): string {
  if (isAxiosError<{ message?: unknown }>(error)) {
    const { response, code } = error;
    if (code === 'ECONNABORTED' || code === 'ETIMEDOUT') return '预览请求超时，请稍后重试';
    if (!response) return '无法连接预览服务，请检查网络后重试';
    if (response.status === 401) return '登录已失效，请重新登录后预览';
    if (response.status === 403) return '没有权限预览此文件';
    if (response.status === 404) return '未找到文件或预览接口，请检查文件和服务地址';
    // 业务异常由后端以 HTTP 400 返回，其他响应可能包含网关页面或内部错误。
    const message = response.data?.message;
    if (response.status === 400 && typeof message === 'string' && message.trim()) return message.trim();
  } else if (error instanceof Error && /^(登录或租户已切换|阅读入口无效或已失效|阅读授权无效|当前文件暂不支持在线预览)/.test(error.message)) {
    return error.message;
  }
  return fallback;
}
