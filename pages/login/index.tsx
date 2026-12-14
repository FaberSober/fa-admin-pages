import { useContext, useState } from 'react';
import ConfigLayoutContext from '@features/fa-admin-pages/layout/config/context/ConfigLayoutContext';
import SystemLogo from '@features/fa-admin-pages/components/icons/SystemLogo';
import LoginCuteLayout from './layout/LoginCuteLayout';
import LoginForm from './cube/LoginForm';
import './login.scss';

/**
 * 登录页面
 * @author xu.pengfei
 * @date 2023/7/30 15:55
 */
export default function Login() {
  const { systemConfig } = useContext(ConfigLayoutContext);
  const [failedLogoId, setFailedLogoId] = useState<string>();
  const logoWithText = systemConfig.logoWithText?.trim();

  return (
    <LoginCuteLayout>
      <div className="fa-login-cute-main">
        <div className="fa-login-cute-main-top">
          {logoWithText && logoWithText !== failedLogoId ? (
            <SystemLogo
              key={logoWithText}
              fileId={logoWithText}
              alt={systemConfig.title}
              onError={() => setFailedLogoId(logoWithText)}
            />
          ) : (
            <>
              <SystemLogo fileId={systemConfig.logo} alt="" />
              <span className="fa-login-system-title">{systemConfig.title}</span>
            </>
          )}
        </div>

        <LoginForm />
      </div>
    </LoginCuteLayout>
  );
}
