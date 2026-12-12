import { ReloadOutlined, SyncOutlined } from '@ant-design/icons';
import { DragModal, Fa } from '@fa/ui';
import { EchartsLine } from '@features/fa-admin-pages/components';
import ActivityHeatmap from '@features/fa-admin-pages/components/telemetry/api-activity/ActivityHeatmap';
import { recent, useActivityLinks, useApiActivity } from '@features/fa-admin-pages/components/telemetry/api-activity/useApiActivity';
import api, { type ActivityDay, type Counts, type UserRank } from '@features/fa-admin-pages/services/base/telemetry/apiActivity';
import { Alert, App, Button, Card, DatePicker, Empty, Segmented, Select, Spin, Table } from 'antd';
import dayjs from 'dayjs';
import { useState } from 'react';

const rate = ({ errors, total }: Counts) => total ? ((1 - errors / total) * 100).toFixed(2) + '%' : '—';
const average = ({ duration, total }: Counts) => total ? Math.round(duration / total).toLocaleString() + ' ms' : '—';
const countColumns = [
  { title: '调用次数', dataIndex: 'total', render: (n: number) => n.toLocaleString() },
  { title: '成功次数', render: (_: unknown, row: Counts) => (row.total - row.errors).toLocaleString() },
  { title: '异常次数', dataIndex: 'errors', render: (n: number) => n.toLocaleString() },
  { title: '成功率', render: (_: unknown, row: Counts) => rate(row) },
  { title: '平均耗时', render: (_: unknown, row: Counts) => average(row) },
];

export default function ApiActivityPage() {
  const { message } = App.useApp();
  const [range, setRange] = useState(() => recent(6));
  const [userId, setUserId] = useState<string>();
  const [tab, setTab] = useState('用户排行');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const { canRebuild, openLog } = useActivityLinks();
  const overview = useApiActivity(range, true, true);
  const detail = useApiActivity(range, true, false, userId, !!userId);
  const { report, error } = userId ? detail : overview;
  const ranks = overview.report?.ranking ?? [];
  const days = report?.days ?? [];
  const sum = days.reduce((acc, row) => ({
    total: acc.total + row.total, duration: acc.duration + row.duration, errors: acc.errors + row.errors,
  }), { total: 0, duration: 0, errors: 0 });
  const metrics = [
    ['API 调用总量', sum.total.toLocaleString()], ['活跃用户', userId ? Number(sum.total > 0) : report?.users],
    ['成功率', rate(sum)], ['平均耗时', average(sum)],
  ];
  const onDay = openLog && ((day: string) => openLog({ start: day, end: day }, userId));

  function refresh() {
    overview.refresh();
    if (userId) detail.refresh();
  }

  async function rebuild() {
    setBusy(true);
    try {
      const res = await api.rebuild(range);
      if (res.status !== Fa.RES_CODE.OK) throw new Error(res.message);
      message.success('已重新统计 ' + res.data + ' 天');
      setConfirm(false);
      refresh();
    } catch {
      message.error('重新统计失败，请检查任务状态后重试');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fa-full-content fa-scroll">
      <div className="activity-page">
        <div className="activity-actions">
          <strong>API 使用统计</strong>
          <DatePicker.RangePicker allowClear={false} disabledDate={(date) => date.isAfter(dayjs(), 'day')}
            value={[dayjs(range.start), dayjs(range.end)]}
            presets={[3, 6, 12].map((n) => ({ label: '近 ' + n + ' 个月', value: [dayjs(recent(n).start), dayjs()] }))}
            onChange={(_, [start, end]) => {
              if (dayjs(start).isBefore(dayjs(end).subtract(1, 'year').add(1, 'day'), 'day')) {
                message.warning('统计范围最多一年');
                return;
              }
              setRange({ start, end });
              setUserId(undefined);
            }} />
          <Select allowClear showSearch={{ optionFilterProp: 'label' }} style={{ width: 184 }} placeholder="全部用户" value={userId}
            options={ranks.map((row) => ({ value: row.id, label: (row.name || '已删除用户') + ' · ' + row.id }))}
            onChange={(id) => { setUserId(id); setTab(id ? '每日统计' : '用户排行'); }} />
          {canRebuild && <Button icon={<SyncOutlined />} onClick={() => setConfirm(true)}>重新统计</Button>}
          <Button icon={<ReloadOutlined />} onClick={refresh}>刷新</Button>
        </div>
        {error ? <Alert type="error" title="统计加载失败，请刷新重试" /> : !report ? <Spin /> : <>
          <div className="activity-metrics">
            {metrics.map(([name, value]) => <Card key={name} size="small"><span>{name}</span><b>{value}</b></Card>)}
          </div>
          <div className="activity-charts">
            <Card size="small" title="API 调用趋势">
              <div style={{ height: 276 }}>
                {days.length ? <EchartsLine dataX={days.map((day) => day.date)} dataY={[
                  { name: '调用次数', data: days.map((day) => day.total) },
                  { name: '成功', data: days.map((day) => day.total - day.errors) },
                  { name: '异常', data: days.map((day) => day.errors) },
                ]} /> : <Empty description="暂无统计数据" />}
              </div>
            </Card>
            <Card size="small" title="每日系统活跃度" styles={{ body: { padding: 0 } }}>
              <ActivityHeatmap range={range} days={days} onDay={onDay} />
            </Card>
          </div>
          <Card size="small" title={<Segmented options={['用户排行', '每日统计']} value={tab} onChange={setTab} />}
            extra="统计每 5 分钟更新，异常数不含 401">
            {tab === '用户排行' ? (
              <Table<UserRank> size="small" scroll={{ x: 800 }} rowKey="id" dataSource={ranks.filter((r) => !userId || r.id === userId)} columns={[
                { title: '用户', render: (_, row) => <Button type="link" onClick={() => { setUserId(row.id); setTab('每日统计'); }}>{row.name || row.id}</Button> },
                ...countColumns,
                { title: '用户 ID', dataIndex: 'id' },
              ]} />
            ) : (
              <Table<ActivityDay> size="small" scroll={{ x: 800 }} rowKey="date" dataSource={[...days].reverse()} columns={[
                { title: '日期', dataIndex: 'date' }, { title: '活跃用户', dataIndex: 'users' }, ...countColumns,
                { title: '操作', hidden: !onDay, render: (_, row) => <Button type="link" onClick={() => onDay?.(row.date)}>查看明细</Button> },
              ]} />
            )}
          </Card>
        </>}
        <DragModal open={confirm} title="重新统计 API 调用" confirmLoading={busy} onOk={rebuild} onCancel={() => setConfirm(false)}>
          <p>将按日期重新汇总 {range.start} 至 {range.end} 的全部用户请求日志。仅重算功能上线后尚未归档的日期。已开始归档或没有明细的日期保留原统计。</p>
        </DragModal>
      </div>
    </div>
  );
}
