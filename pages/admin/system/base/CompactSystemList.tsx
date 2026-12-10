import type { FaberTable } from '@fa/ui';
import { ConfigProvider, theme, Typography } from 'antd';
import type { ReactNode } from 'react';
import './compact-system-list.scss';

const controlHeight = 28;

interface CompactSystemListProps {
  title: string;
  query: ReactNode;
  children: ReactNode;
  summary?: ReactNode;
  embedded?: boolean;
}

export default function CompactSystemList({ title, query, children, summary, embedded }: CompactSystemListProps) {
  const { token } = theme.useToken();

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
            cellPaddingInlineSM: 12,
          },
          Pagination: { itemActiveBg: token.colorPrimary },
        },
      }}
    >
      <section className={`fa-system-list ${embedded ? 'fa-system-list-embedded' : 'fa-full-content'}`} aria-label={title}>
        {summary && <div className="fa-system-list-summary">{summary}</div>}
        <header className="fa-system-list-header">
          <Typography.Title level={5}>{title}</Typography.Title>
          <ConfigProvider theme={{ token: { controlHeight } }}>{query}</ConfigProvider>
        </header>
        {children}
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
