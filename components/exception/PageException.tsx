import { ArrowLeftOutlined, HomeOutlined, LoginOutlined, ReloadOutlined } from '@ant-design/icons';
import { Button, theme } from 'antd';
import type { CSSProperties, ReactNode } from 'react';
import ExceptionIllustration from './ExceptionIllustration';
import { pageExceptionPresets, type PageExceptionStatus } from './pageExceptionPresets';
import './PageException.css';

export interface PageExceptionProps {
  status: PageExceptionStatus;
  title?: string;
  description?: ReactNode;
  primaryText?: string;
  secondaryText?: string;
  onPrimary?: () => void;
  onSecondary?: () => void;
}

/** 仅展示异常状态，操作由调用方提供，不内置请求或路由副作用。 */
export default function PageException({ status, title, description, primaryText, secondaryText, onPrimary, onSecondary }: PageExceptionProps) {
  const { token } = theme.useToken();
  const preset = pageExceptionPresets.find((item) => item.status === status)!;
  const PrimaryIcon = status === '401' ? LoginOutlined : status === '403' || status === '404' ? HomeOutlined : ReloadOutlined;
  const SecondaryIcon = status === '403' || status === '404' ? ArrowLeftOutlined : HomeOutlined;

  return (
    <section
      className="fa-full-content fa-page-exception"
      aria-label={title ?? preset.title}
      style={{
        '--page-exception-text': token.colorText,
        '--page-exception-muted': token.colorTextSecondary,
      } as CSSProperties}
    >
      <div className="fa-page-exception-content">
        <div className="fa-page-exception-visual">
          <ExceptionIllustration status={status} />
        </div>
        <div className="fa-page-exception-caption">{preset.group === 'http' ? `${preset.code} / ${preset.caption}` : preset.caption}</div>
        <h1 className="fa-page-exception-title">{title ?? preset.title}</h1>
        <p className="fa-page-exception-description">{description ?? preset.description}</p>
        {(onPrimary || onSecondary) && (
          <div className="fa-page-exception-actions">
            {onPrimary && <Button type="primary" size="large" icon={<PrimaryIcon />} onClick={onPrimary}>{primaryText ?? preset.primaryText}</Button>}
            {onSecondary && <Button size="large" icon={<SecondaryIcon />} onClick={onSecondary}>{secondaryText ?? preset.secondaryText}</Button>}
          </div>
        )}
      </div>
    </section>
  );
}
