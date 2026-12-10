import { useContext } from 'react';
import { Link } from 'react-router-dom';
import { SITE_INFO } from '@/configs';
import { ConfigLayoutContext } from '../../config/context/ConfigLayoutContext';
import SystemLogo from '@features/fa-admin-pages/components/icons/SystemLogo';

/**
 * @author xu.pengfei
 * @date 2022/9/23
 */
export default function Logo() {
  const { systemConfig } = useContext(ConfigLayoutContext);
  return (
    <Link
      to={SITE_INFO.HOME_LINK}
      className="fa-menu-logo"
      aria-label={`${systemConfig.title} 首页`}
    >
      <SystemLogo fileId={systemConfig.logo} alt="" className="fa-menu-logo-img" />
      <span className="fa-menu-logo-title" title={systemConfig.title}>{systemConfig.title}</span>
    </Link>
  );
}
