import { AppstoreAddOutlined } from '@ant-design/icons';
import { Avatar, Button } from 'antd';
import { useContext, useEffect, useState } from 'react';
import { UserLayoutContext } from '@features/fa-admin-pages/layout';
import { alertApi, fileSaveApi } from '@features/fa-admin-pages/services';
import './HelloBanner.scss';

export interface HelloBannerProps {
  onCustomize?: () => void;
}

function getGreeting(hour: number) {
  if (hour < 6) return '凌晨好';
  if (hour < 12) return '早安';
  if (hour < 14) return '中午好';
  if (hour < 18) return '下午好';
  return '晚上好';
}

export function HelloBanner({ onCustomize }: HelloBannerProps) {
  const { user, unreadCount, selectedTenant } = useContext(UserLayoutContext);
  const [now, setNow] = useState(() => new Date());
  const [alertCount, setAlertCount] = useState<number>();

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    setAlertCount(undefined);
    alertApi.count({ query: { deal: false } }).then(({ data }) => {
      if (active) setAlertCount(data);
    }).catch(() => {
      if (active) setAlertCount(undefined);
    });
    return () => { active = false; };
  }, [selectedTenant?.tenantId]);

  return (
    <div className="fa-admin-hello-banner">
      <Avatar shape="square" size={42} src={user.img ? fileSaveApi.genLocalGetFilePreview(user.img) : undefined}>
        {(user.name || user.username)?.charAt(0)}
      </Avatar>
      <div className="fa-admin-hello-banner__info">
        <div className="fa-admin-hello-banner__heading">
          <strong title={user.name}>{getGreeting(now.getHours())}，{user.name || user.username}</strong>
          {user.username && user.name && user.name !== user.username && <span title={user.username}>@{user.username}</span>}
        </div>
        <time>{now.toLocaleDateString('zh-CN', { dateStyle: 'long' })} {now.toLocaleDateString('zh-CN', { weekday: 'long' })}</time>
      </div>
      <dl>
        <div><dt>未读消息</dt><dd>{unreadCount}</dd></div>
        <div><dt>未处理预警</dt><dd className={Number(alertCount) > 0 ? 'has-alerts' : undefined}>{alertCount ?? '—'}</dd></div>
      </dl>
      {onCustomize && (
        <div className="fa-admin-hello-banner__action">
          <Button icon={<AppstoreAddOutlined />} onClick={onCustomize} aria-label="自定义工作台" title="自定义工作台">
            <span className="fa-admin-hello-banner__action-label">自定义工作台</span>
          </Button>
        </div>
      )}
    </div>
  );
}

HelloBanner.displayName = 'HelloBanner'; // 必须与方法名称一致
HelloBanner.libraryIcon = (
  <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" rx="9" fill="#976cff" opacity=".17" />
    <path d="M5 11a4 4 0 0 1 4-4h13a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4h-8l-6 4v-4a4 4 0 0 1-3-4z" fill="#9673f7" />
    <path d="M11 13v1m8-1v1m-8 3q4 5 8 0" fill="none" stroke="white" strokeWidth="1.8" strokeLinecap="round" />
    <path d="m25 3 1.5 4L30 8.5 26.5 10 25 14l-1.5-4L20 8.5 23.5 7z" fill="#ffda70" />
  </svg>
);
HelloBanner.title = '欢迎';
HelloBanner.description = '欢迎组件';
HelloBanner.requiredInLayout = true;
HelloBanner.showTitle = false; // 是否展示Card的Title
HelloBanner.permission = ''; // 需要的权限-对应RbacMenu.linkUrl
HelloBanner.w = 24; // 宽度-网格-max=24
HelloBanner.h = 3; // 高度-每个单位20px
