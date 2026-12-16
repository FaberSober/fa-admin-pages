import { expect, it } from 'vitest';
import { previewError } from './previewError';

const failure = (status: number, message = '') => ({ isAxiosError: true, response: { status, data: { message } } });

it('显示业务错误并隐藏内部异常', () => {
  expect(previewError(failure(400, '未找到预览示例'), '加载失败')).toBe('未找到预览示例');
  expect(previewError(failure(500, 'internal error'), '加载失败')).toBe('加载失败');
  expect(previewError(new Error('登录或租户已切换'), '加载失败')).toBe('登录或租户已切换');
});

it('区分登录、权限、超时和网络错误', () => {
  expect(previewError(failure(401), '')).toContain('重新登录');
  expect(previewError(failure(403), '')).toContain('权限');
  expect(previewError({ isAxiosError: true, code: 'ECONNABORTED' }, '')).toContain('超时');
  expect(previewError({ isAxiosError: true, code: 'ERR_NETWORK' }, '')).toContain('网络');
});
