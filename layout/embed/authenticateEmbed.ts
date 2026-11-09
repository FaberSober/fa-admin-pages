import { getToken, LoginMode, setLoginMode, setToken } from '@fa/ui';
import { authApi } from '@features/fa-admin-pages/services';

/** 复用普通登录态，不新增嵌入会话或业务接口鉴权协议。 */
export async function authenticateEmbed(token?: string): Promise<void> {
  if (token) {
    const res = await authApi.loginByToken(token);
    setToken(res.data.tokenValue);
    setLoginMode(LoginMode.LOCAL);
  } else if (!getToken()) {
    throw new Error('缺少访问凭证，请使用完整链接访问');
  }
}
