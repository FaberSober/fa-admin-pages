import { Tag, theme, Typography } from 'antd';
import { type ComponentPropsWithoutRef, type ReactNode, type RefObject, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import styles from './CursorFollowCard.module.scss';

export type CursorFollowTriggerProps = Pick<
  ComponentPropsWithoutRef<'button'>,
  'onPointerEnter' | 'onPointerMove' | 'onPointerLeave' | 'onFocus' | 'onBlur' | 'onKeyDown'
>;

function positionCard(card: HTMLDivElement, x: number, y: number) {
  const gap = 12;
  const left = x + gap + card.offsetWidth <= window.innerWidth - gap ? x + gap : x - gap - card.offsetWidth;
  const top = y + gap + card.offsetHeight <= window.innerHeight - gap ? y + gap : y - gap - card.offsetHeight;
  card.style.transform = `translate(${Math.max(gap, left)}px, ${Math.max(gap, top)}px)`;
}

/**
 * 单实例平滑跟随鼠标的悬停卡片 Hook。
 * 适用于高密度网格、时间轴、热力图等高频滑动场景，避免 Tooltip 反复销毁重构造成闪烁。
 */
export function useCursorFollowCard<T>(scopeKey = '') {
  const [state, setState] = useState<{ value: T; scope: string }>();
  const cursor = useRef({ x: 0, y: 0 });
  const cardRef = useRef<HTMLDivElement>(null);
  const active = state?.scope === scopeKey ? state.value : undefined;

  useLayoutEffect(() => {
    if (cardRef.current) positionCard(cardRef.current, cursor.current.x, cursor.current.y);
  });

  const hide = () => setState(undefined);

  function bindTrigger(value: T): CursorFollowTriggerProps {
    return {
      onPointerEnter: (event) => {
        if (event.pointerType === 'touch') return;
        cursor.current = { x: event.clientX, y: event.clientY };
        setState({ value, scope: scopeKey });
      },
      onPointerMove: (event) => {
        if (event.pointerType === 'touch' || !cardRef.current) return;
        cursor.current = { x: event.clientX, y: event.clientY };
        positionCard(cardRef.current, event.clientX, event.clientY);
      },
      onPointerLeave: hide,
      onFocus: (event) => {
        if (!event.currentTarget.matches(':focus-visible')) return;
        const rect = event.currentTarget.getBoundingClientRect();
        cursor.current = { x: rect.right, y: rect.bottom };
        setState({ value, scope: scopeKey });
      },
      onBlur: hide,
      onKeyDown: (event) => {
        if (event.key === 'Escape') hide();
      },
    };
  }

  return { active, cardRef, bindTrigger, hide };
}

export function CursorFollowCard({
  cardRef,
  title,
  badge,
  subtitle,
  children,
}: {
  cardRef: RefObject<HTMLDivElement>;
  title?: ReactNode;
  badge?: ReactNode;
  subtitle?: ReactNode;
  children?: ReactNode;
}) {
  const { token } = theme.useToken();

  return createPortal(
    <div
      ref={cardRef}
      className={styles.popover}
      role="tooltip"
      style={{
        background: token.colorBgElevated,
        color: token.colorText,
        boxShadow: token.boxShadowSecondary,
      }}
    >
      {(title != null || badge != null) && (
        <div className={styles.popoverTitle}>
          {title != null && <strong>{title}</strong>}
          {badge != null && (typeof badge === 'string' ? <Tag>{badge}</Tag> : badge)}
        </div>
      )}
      {subtitle != null && <Typography.Text type="secondary">{subtitle}</Typography.Text>}
      {children}
    </div>,
    document.body,
  );
}
