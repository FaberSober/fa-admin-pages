import { HeatMapOutlined } from '@ant-design/icons';
import ActivityHeatmap, { ActivityLegend } from '@features/fa-admin-pages/components/telemetry/api-activity/ActivityHeatmap';
import { activityGrid } from '@features/fa-admin-pages/components/telemetry/api-activity/activityGrid';
import { dateFormat, useActivityLinks, useApiActivity } from '@features/fa-admin-pages/components/telemetry/api-activity/useApiActivity';
import { UserLayoutContext } from '@features/fa-admin-pages/layout';
import { useSize } from 'ahooks';
import { Alert, Segmented, Spin } from 'antd';
import dayjs from 'dayjs';
import { useContext, useRef, useState } from 'react';

export function ApiActivityHeatmapCube() {
  const { user } = useContext(UserLayoutContext);
  const { canViewAll: hasActivityPermission, openLog } = useActivityLinks();
  const canViewAll = user.superAdmin === true && hasActivityPermission;
  const cubeRef = useRef<HTMLElement>(null);
  const width = useSize(cubeRef)?.width ?? 0;
  const [scope, setScope] = useState('我的');
  const all = canViewAll && scope === '全部';
  // 为图表内边距（28px）、星期标签（22px）和纵向滚动条（18px）预留宽度。
  const weeks = Math.max(1, Math.min(104, Math.floor((width - 68) / 14)));
  const today = dayjs();
  const start = today.subtract((today.day() + 6) % 7, 'day').subtract(weeks - 1, 'week');
  const range = { start: start.format(dateFormat), end: today.format(dateFormat) };
  const { report, error } = useApiActivity(range, all, false, undefined, width > 0);
  const summary = report && activityGrid(range, report.days);
  return (
    <section className="activity-cube" ref={cubeRef}>
      <div className="activity-toolbar">
        <HeatMapOutlined />
        <strong>累计调用 {summary ? summary.total.toLocaleString() + ' 次' : '—'} · 连续活跃 {summary ? summary.streak + ' 天' : '—'}</strong>
        {canViewAll && <Segmented size="small" options={['我的', '全部']} value={scope} onChange={setScope} />}
        <ActivityLegend />
      </div>
      {error ? <Alert type="warning" title="活跃度加载失败，请重新打开工作台" /> : report ?
        <ActivityHeatmap range={range} days={report.days} showSummary={false}
          onDay={openLog && ((date) => openLog({ start: date, end: date }, all ? undefined : user.id))} /> : <Spin />}
    </section>
  );
}

ApiActivityHeatmapCube.displayName = 'ApiActivityHeatmapCube';
ApiActivityHeatmapCube.title = '每日系统活跃度';
ApiActivityHeatmapCube.description = '查看每日 API 调用热力图';
ApiActivityHeatmapCube.showTitle = false;
ApiActivityHeatmapCube.permission = '';
ApiActivityHeatmapCube.w = 16;
ApiActivityHeatmapCube.h = 8;
ApiActivityHeatmapCube.libraryIcon = (
  <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" rx="9" fill="#787aff" opacity=".16" />
    {['#789aff', '#a68eff', '#566cd3', '#587aec', '#c3a7ff', '#92baff', '#b499ff', '#7587ee', '#acbbff'].map((fill, i) =>
      <rect key={fill} x={6 + (i % 3) * 7} y={6 + Math.floor(i / 3) * 7} width="5.5" height="5.5" rx="1.4" fill={fill} />)}
  </svg>
);
