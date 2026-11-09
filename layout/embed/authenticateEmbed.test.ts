import { beforeEach, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ getToken: vi.fn(), setToken: vi.fn(), setLoginMode: vi.fn(), loginByToken: vi.fn() }));
vi.mock('@fa/ui', () => ({ ...mocks, LoginMode: { LOCAL: '1' } }));
vi.mock('@features/fa-admin-pages/services', () => ({ authApi: { loginByToken: mocks.loginByToken } }));
import { authenticateEmbed } from './authenticateEmbed';

beforeEach(() => { vi.clearAllMocks(); mocks.getToken.mockReturnValue(null); });
it('uses the existing token login API and saves the ordinary login session', async () => {
  mocks.loginByToken.mockResolvedValue({ data: { tokenValue: 'login-token' } });
  await authenticateEmbed('account-token');
  expect(mocks.loginByToken).toHaveBeenCalledExactlyOnceWith('account-token');
  expect(mocks.setToken).toHaveBeenCalledExactlyOnceWith('login-token');
  expect(mocks.setLoginMode).toHaveBeenCalledExactlyOnceWith('1');
});
it('reuses the ordinary login session when refreshing the clean embed URL', async () => {
  mocks.getToken.mockReturnValue('existing-login');
  await authenticateEmbed();
  expect(mocks.loginByToken).not.toHaveBeenCalled();
  expect(mocks.setToken).not.toHaveBeenCalled();
});
it('rejects access without an entry credential or a login session', async () => {
  await expect(authenticateEmbed()).rejects.toThrow('缺少访问凭证');
  expect(mocks.loginByToken).not.toHaveBeenCalled();
});
it('does not store a credential or retry after a failed exchange', async () => {
  mocks.loginByToken.mockRejectedValue(new Error('invalid'));
  await expect(authenticateEmbed('bad-token')).rejects.toThrow('invalid');
  expect(mocks.loginByToken).toHaveBeenCalledTimes(1);
  expect(mocks.setToken).not.toHaveBeenCalled();
  expect(mocks.setLoginMode).not.toHaveBeenCalled();
});
