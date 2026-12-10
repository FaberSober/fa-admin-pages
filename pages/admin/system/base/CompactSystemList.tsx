import { BaseBizTable, type FaberTable } from '@fa/ui';
import { ConfigProvider, Space, theme, Typography } from 'antd';
import { Children, cloneElement, isValidElement, type ReactNode } from 'react';
import './compact-system-list.scss';

interface CompactSystemListProps {
  title?: string;
  titleExtra?: ReactNode;
  query?: ReactNode;
  children: ReactNode;
  summary?: ReactNode;
  embedded?: boolean;
  className?: string;
  'aria-label'?: string;
}

export default function CompactSystemList({
  title,
  titleExtra,
  query,
  children,
  summary,
  embedded,
  className,
  'aria-label': ariaLabel = title,
}: CompactSystemListProps) {
  const { token } = theme.useToken();
  const heading = title && <Typography.Title level={5}>{title}</Typography.Title>;

  return (
    <ConfigProvider
      theme={{
        components: {
          Table: {
            headerBorderRadius: 0,
            headerBg: 'var(--fa-compact-log-table-header)',
            headerSortActiveBg: 'var(--fa-compact-log-table-header)',
            headerSortHoverBg: token.colorFillTertiary,
            bodySortBg: token.colorBgContainer,
            headerColor: token.colorTextSecondary,
            headerSplitColor: 'transparent',
            borderColor: token.colorBorderSecondary,
            cellPaddingBlockSM: 6,
            cellPaddingInlineSM: 12,
          },
          Pagination: { itemActiveBg: token.colorPrimary },
        },
      }}
    >
      <section
        className={['fa-system-list', embedded ? 'fa-system-list-embedded' : 'fa-full-content', className].filter(Boolean).join(' ')}
        aria-label={ariaLabel}
      >
        {summary && <div className="fa-system-list-summary">{summary}</div>}
        {(title || titleExtra || query) && (
          <header className="fa-system-list-header">
            {titleExtra ? <Space size={4}>{heading}{titleExtra}</Space> : heading}
            {query}
          </header>
        )}
        {Children.map(children, (child) =>
          isValidElement<Pick<FaberTable.BaseTableProps, 'scrollbarPosition'>>(child) && child.type === BaseBizTable
            ? cloneElement(child, { scrollbarPosition: 'bottom' })
            : child,
        )}
      </section>
    </ConfigProvider>
  );
}

export function compactSystemColumns<T>(columns: FaberTable.ColumnsProp<T>[], numericFields: readonly string[] = []) {
  const numeric = new Set(['id', 'crtTime', 'updTime', ...numericFields]);
  return columns.map((column) => {
    const key = column.dataIndex;
    const styleClass = column.tcType === 'menu'
      ? 'fa-system-list-operation'
      : typeof key === 'string' && numeric.has(key) ? 'fa-system-list-number' : '';
    const width = key === 'crtTime' || key === 'updTime' ? Math.max(Number(column.width) || 0, 184) : column.width;
    return styleClass ? { ...column, width, className: [column.className, styleClass].filter(Boolean).join(' ') } : column;
  });
}
