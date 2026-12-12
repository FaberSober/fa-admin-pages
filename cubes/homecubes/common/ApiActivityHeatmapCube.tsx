import { HeatMapOutlined, ReloadOutlined } from '@ant-design/icons';
import ActivityHeatmap from '@features/fa-admin-pages/components/telemetry/api-activity/ActivityHeatmap';
import { recent, useActivityLinks, useApiActivity } from '@features/fa-admin-pages/components/telemetry/api-activity/useApiActivity';
import { UserLayoutContext } from '@features/fa-admin-pages/layout';
import { Alert, Button, Segmented, Select, Spin } from 'antd';
import { useContext, useState } from 'react';

export function ApiActivityHeatmapCube() {
  const { user } = useContext(UserLayoutContext);
  const { canViewAll, openLog } = useActivityLinks();
  const [months, setMonths] = useState(6);
  const [scope, setScope] = useState('我的');
  const all = canViewAll && scope === '全部';
  const range = recent(months);
  const { report, error, refresh } = useApiActivity(range, all);
  return (
    <section className="activity-cube">
      <div className="activity-toolbar">
        <HeatMapOutlined /><strong>每日系统活跃度（API 调用热力图）</strong>
        {canViewAll && <Segmented size="small" options={['我的', '全部']} value={scope} onChange={setScope} />}
        <Select size="small" aria-label="统计周期" value={months} onChange={setMonths} options={[
          { label: '近三个月', value: 3 }, { label: '近半年', value: 6 }, { label: '近一年', value: 12 },
        ]} />
        <Button type="text" size="small" aria-label="刷新活跃度" icon={<ReloadOutlined />} onClick={refresh} />
      </div>
      {error ? <Alert type="warning" title="活跃度加载失败，请刷新重试" /> : report ?
        <ActivityHeatmap range={range} days={report.days}
          onDay={openLog && ((date) => openLog({ start: date, end: date }, all ? undefined : user.id))} /> : <Spin />}
    </section>
  );
}

ApiActivityHeatmapCube.displayName = 'ApiActivityHeatmapCube';
ApiActivityHeatmapCube.title = '每日系统活跃度';
ApiActivityHeatmapCube.description = '查看每日 API 调用热力图';
ApiActivityHeatmapCube.showTitle = false;
ApiActivityHeatmapCube.permission = '';
ApiActivityHeatmapCube.w = 14;
ApiActivityHeatmapCube.h = 11;
ApiActivityHeatmapCube.libraryIcon = (
  <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" rx="9" fill="#787aff" opacity=".16" />
    {['#789aff', '#a68eff', '#566cd3', '#587aec', '#c3a7ff', '#92baff', '#b499ff', '#7587ee', '#acbbff'].map((fill, i) =>
      <rect key={fill} x={6 + (i % 3) * 7} y={6 + Math.floor(i / 3) * 7} width="5.5" height="5.5" rx="1.4" fill={fill} />)}
  </svg>
);
