import { CursorFollowCard, useCursorFollowCard } from '@features/fa-admin-pages/components';
import type { ActivityDay, ActivityRange } from '@features/fa-admin-pages/services/base/telemetry/apiActivity';
import dayjs from 'dayjs';
import { type CSSProperties, useEffect, useMemo, useRef } from 'react';
import { activityGrid } from './activityGrid';
import './activity.scss';

export function ActivityLegend() {
  return (
    <span className="activity-legend">
      少{[0, 1, 2, 3, 4].map((level) => <i key={level} className={'level-' + level} aria-hidden="true" />)}多
    </span>
  );
}

export default function ActivityHeatmap({ range, days, onDay, showSummary = true }: {
  range: ActivityRange;
  days: ActivityDay[];
  onDay?: (date: string) => void;
  showSummary?: boolean;
}) {
  const { cells, streak, total, weeks } = useMemo(() => activityGrid(range, days), [range, days]);
  const scroll = useRef<HTMLDivElement>(null);
  const { active, bindTrigger, cardRef, hide } = useCursorFollowCard<typeof cells[number]>(range.start + range.end + total);
  useEffect(() => {
    const el = scroll.current;
    if (el) el.scrollLeft = el.scrollWidth;
  }, [weeks]);

  return (
    <div className="activity-map">
      {showSummary && <div className="activity-summary">
        <span>累计调用 <b>{total.toLocaleString()}</b> 次</span>
        <span>连续活跃 <b>{streak}</b> 天</span>
        <ActivityLegend />
      </div>}
      <div className="activity-scroll" ref={scroll} onScroll={hide}>
        <div className="activity-grid" style={{ '--weeks': weeks, gridTemplateColumns: '18px repeat(' + weeks + ', minmax(10px, 1fr))', minWidth: 22 + weeks * 14 } as CSSProperties}>
          {['一', '', '三', '', '五', '', '日'].map((name, i) => name && <span key={name} style={{ gridColumn: 1, gridRow: i + 2 }}>{name}</span>)}
          {cells.map((cell, i) => {
            const date = dayjs(cell.date);
            if (date.date() !== 1 && (i !== 0 || (weeks > 3 && date.daysInMonth() - date.date() < 14))) return null;
            if (cell.column > weeks && weeks > 2) return null;
            return <span key={cell.date} className="activity-month" style={{ gridRow: 1, gridColumn: cell.column }}>{date.month() === 0 ? date.format('YY年M月') : date.format('M月')}</span>;
          })}
          {cells.map((cell) => (
            <button type="button" key={cell.date} className={'level-' + cell.level}
              aria-label={cell.date + '，' + (cell.day ? cell.day.total + ' 次' : '暂无统计')}
              aria-disabled={!onDay || !cell.day}
              style={{ gridColumn: cell.column, gridRow: cell.row }}
              {...bindTrigger(cell)} onClick={() => { if (cell.day) onDay?.(cell.date); }} />
          ))}
        </div>
      </div>
      {active && <CursorFollowCard cardRef={cardRef} title={active.date + ' 星期' + '日一二三四五六'[dayjs(active.date).day()]}>
        {active.day ? <div className="activity-tooltip">
          <span>API 调用</span><b>{active.day.total.toLocaleString()} 次</b>
          <span>请求成功</span><b>{(active.day.total - active.day.errors).toLocaleString()} 次</b>
          <span>请求异常</span><b>{active.day.errors.toLocaleString()} 次</b>
          <span>成功率</span><b>{active.day.total ? ((1 - active.day.errors / active.day.total) * 100).toFixed(2) + '%' : '—'}</b>
        </div> : '暂无统计数据'}
      </CursorFollowCard>}
    </div>
  );
}
