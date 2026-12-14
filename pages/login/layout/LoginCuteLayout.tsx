import { type CSSProperties, useContext } from 'react';
import { trim } from 'lodash';
import { type Fa, fileSaveApi } from '@fa/ui';
import { DEFAULT_LOGIN_BACKGROUND_URL } from '@/configs';
import { ConfigLayoutContext } from '@features/fa-admin-pages/layout/config/context/ConfigLayoutContext';
import styles from './LoginCuteLayout.module.scss';

/**
 *
 * @author xu.pengfei
 * @date 2023/2/6 10:26
 */
export default function LoginCuteLayout({ children }: Fa.BaseChildProps) {
  const { systemConfig } = useContext(ConfigLayoutContext);
  const isCute = systemConfig.loginPageType === 'cute';
  const configuredBgUrl = trim(systemConfig.loginBg) ? fileSaveApi.genLocalGetFile(systemConfig.loginBg) : '';
  const bgStyle: CSSProperties = {
    backgroundImage: configuredBgUrl
      ? `url(${configuredBgUrl}), url(${DEFAULT_LOGIN_BACKGROUND_URL})`
      : `url(${DEFAULT_LOGIN_BACKGROUND_URL})`,
    backgroundPosition: 'center',
    backgroundRepeat: 'no-repeat',
    backgroundSize: configuredBgUrl ? 'cover, cover' : 'cover',
  };

  return (
    <div className={styles['main-container']}>
      <div className="fa-full-content" style={bgStyle}>
        {!isCute && (
          <div className={styles.bannerDiv}>
            <div>
              <div className={styles.bannerTitle} style={{ color: systemConfig.titleColor }}>
                {systemConfig.title || '-'}
              </div>
              <div className={styles.bannerSubTitle} style={{ color: systemConfig.subTitleColor }}>
                {systemConfig.subTitle || '-'}
              </div>
            </div>
          </div>
        )}
        <div className={styles.mainDiv}>
          <div className={isCute ? styles.main : styles.defaultPanel}>{children}</div>
        </div>
        {!isCute && (
          <div className={styles.footerDiv}>
            <div className={styles.footerMain} style={{ color: systemConfig.copColor }}>
              {systemConfig.cop}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
