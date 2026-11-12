import { expect, it } from 'vitest';
import { arrangeTimeline, expandFlowTimeline, bucketOpacity, planBlockStyle, planStatCards, describeTimelineCron, middleEllipsis, sliceTimelineModel, timelineActivityBins, timelineClickTarget, timelineCollapsed, timelineDensity, timelineDensityOpacities, timelineExecutionRows, timelineModel, timelinePan, timelineRangeOffset, timelineTooltipHtml, timelineZoomWindow, timelineStatCards, timelineVisibleRows, timelineWindow, visiblePlanRows, type TimelineEntry } from './timeline';
import { timelineTaskTooltip } from './timeline';

it('展开单次任务流时节点对齐日期，未启动节点无时间块且任务统计不变', () => {
  const entry: TimelineEntry = { id: 10, jobId: 1, jobName: '流程', jobType: 1, cron: null, beginTime: '2026-11-10T23:50:00', endTime: null, duration: null, durationMs: null, status: 1 };
  const other = { ...entry, id: 11, jobId: 2, jobName: '其他', jobType: 0 };
  const model = timelineModel([entry, other], '2026-11-11', [], '2026-11-11T00:10:00');
  const base = { flowLogId: 10, clazzPath: 'Task', attempt: 1 };
  const expanded = expandFlowTimeline(model, entry, [
    { ...base, id: 1, nodeId: 'a', nodeName: '跨天', status: 40, beginTime: '2026-11-10 23:55:00', endTime: '2026-11-11 00:05:00', jobLogId: 20 },
    { ...base, id: 2, nodeId: 'b', nodeName: '运行中', status: 30, beginTime: '2026-11-11 00:06:00' },
    { ...base, id: 3, nodeId: 'c', nodeName: '等待', status: 0 },
  ], '2026-11-11', '2026-11-11T00:10:00');
  expect(expanded.names).toEqual(['流程', '跨天', '运行中', '等待', '其他']);
  expect(expanded.nodeRows.map(({ row, begin, end }) => ({ row, begin, end }))).toEqual([{ row: 1, begin: 0, end: 300 }, { row: 2, begin: 360, end: 600 }]);
  expect(expanded.meta[3].nodeLabel).toBe('等待执行');
  expect(expanded.rows[1].row).toBe(4);
  expect(expanded.executionCount).toBe(model.executionCount);
  expect(expandFlowTimeline(model, null, [], '2026-11-11', '2026-11-11T00:10:00').names).toEqual(model.names);
});

it('按任务分组并在当天边界截断，缺少结束时间不虚构耗时', () => {
  const entry: TimelineEntry = { id: 1, jobId: 5, jobName: '任务', jobType: 0, cron: '0 * * * * ?', beginTime: '2026-11-11T23:50:00', endTime: '2026-11-12T00:10:00', durationMs: 1200000, duration: 1200, status: 2 };
  const result = timelineModel([entry, { ...entry, id: 2, beginTime: '2026-11-11T12:00:00', endTime: null, status: 1 }], '2026-11-11');
  expect(result.names).toEqual(['任务']);
  expect(result.rows[0].end).toBe(86400);
  expect(result.rows[1].begin).toBe(result.rows[1].end);
});

it('跨天记录在相邻日期截断，只有执行中和停止中延伸到服务端当前时间', () => {
  const entry: TimelineEntry = { id: 1, jobId: 5, jobName: '任务', jobType: 0, cron: null, beginTime: '2026-11-11T23:50:00', endTime: '2026-11-12T00:10:00', durationMs: null, duration: null, status: 2, crossDay: true };
  expect(timelineModel([entry], '2026-11-11').rows[0]).toMatchObject({ begin: 85800, end: 86400, running: false });
  expect(timelineModel([entry], '2026-11-12').rows[0]).toMatchObject({ begin: 0, end: 600, running: false });
  const records = [1, 3, 8, 9].map((status) => ({ ...entry, status, endTime: null }));
  const rows = timelineModel(records, '2026-11-12', [], '2026-11-12T00:30:00').rows;
  expect(rows.map(row => row.end)).toEqual([1800, 1800, 0, 0]);
  expect(rows.map(row => row.running)).toEqual([true, true, false, false]);
});

it('时间窗口限制在当天范围内', () => {
  expect(timelineWindow(1, 90000)).toEqual({ start: 82800, end: 86400 });
  expect(timelineWindow(6, -1)).toEqual({ start: 0, end: 21600 });
  expect(timelineWindow(0.01, 86399)).toEqual({ start: 85800, end: 86400 });
  expect(timelineWindow(601 / 3600, 1.4)).toEqual({ start: 1, end: 602 });
});

it('大量任务仅绘制可见行，保留滚动末尾及部分行偏移', () => {
  expect(timelineVisibleRows(10000, 3400, 340, 34)).toEqual({ start: 100, end: 112, offset: 0, virtual: true });
  expect(timelineVisibleRows(300, 0, 440)).toEqual({ start: 0, end: 300, offset: 0, virtual: false });
  expect(timelineVisibleRows(10000, 4417, 440)).toEqual({ start: 100, end: 112, offset: 17, virtual: true });
  expect(timelineVisibleRows(10000, 999999, 440)).toEqual({ start: 9990, end: 10000, offset: 36, virtual: true });
});

it('一万条记录按任务去重并保留全部明细', () => {
  const entry: TimelineEntry = { id: 1, jobId: 1, jobName: '任务', jobType: 0, cron: null, beginTime: '2026-11-11T12:00:00', endTime: '2026-11-11T12:00:01', durationMs: 1000, duration: 1, status: 2 };
  const entries = Array.from({ length: 10000 }, (_, index) => ({ ...entry, id: index + 1, jobId: index % 100 + 1 }));
  const model = timelineModel(entries, '2026-11-11');
  expect(model.rows).toHaveLength(10000);
  expect(model.names).toHaveLength(100);
  expect(model.executionCount).toBe(100);
  expect(model.jobRows.get('job:100')).toBe(99);
});

it('大任务列表切片后，点击对应的原始执行记录', () => {
  const entry: TimelineEntry = { id: 1, jobId: 1, jobName: '任务', jobType: 0, cron: null, beginTime: '2026-11-11T12:00:00', endTime: null, durationMs: null, duration: null, status: 2 };
  const entries = Array.from({ length: 500 }, (_, index) => ({ ...entry, id: index + 1, jobId: index + 1, jobName: `任务${index + 1}` }));
  const model = sliceTimelineModel(timelineModel(entries, '2026-11-11'), 300, 310);
  expect(model.names).toHaveLength(10);
  expect(model.names[0]).toBe('任务301');
  expect(model.rows[0].row).toBe(0);
  expect(timelineClickTarget('执行记录', 0, model)).toMatchObject({ type: 'detail', entry: { id: 301 } });
});

it('一万个不同任务可定位到末尾并保持可见行数量受限', () => {
  const entry: TimelineEntry = { id: 1, jobId: 1, jobName: '任务', jobType: 0, cron: null, beginTime: '2026-11-11T12:00:00', endTime: null, durationMs: null, duration: null, status: 2 };
  const entries = Array.from({ length: 10000 }, (_, index) => ({ ...entry, id: index + 1, jobId: index + 1 }));
  const model = timelineModel(entries, '2026-11-11');
  const visible = timelineVisibleRows(model.names.length, 999999, 440);
  const slice = sliceTimelineModel(model, visible.start, visible.end);
  expect(model.names).toHaveLength(10000);
  expect(slice.names.length).toBeLessThanOrEqual(12);
  expect(timelineClickTarget('执行记录', slice.rows.length - 1, slice)).toMatchObject({ type: 'detail', entry: { id: 10000 } });
});

it('切换范围时保留起点，超过当天边界时限制到最晚起点', () => {
  expect(timelineRangeOffset(1, 4 * 3600)).toBe(4 * 3600);
  expect(timelineRangeOffset(6, 23 * 3600)).toBe(18 * 3600);
  expect(timelineRangeOffset(24, 4 * 3600)).toBe(4 * 3600);
  expect(timelineRangeOffset(6, timelineRangeOffset(24, 4 * 3600))).toBe(4 * 3600);
});

it('聚合桶与明细按任务合并为同一行，桶按 15 分钟定位，失败数兼容字符串 Long', () => {
  const entry: TimelineEntry = { id: 1, jobId: 5, jobName: '低频', jobType: 0, cron: null, beginTime: '2026-11-11T01:00:00', endTime: '2026-11-11T01:00:01', durationMs: 1000, duration: 1, status: 2 };
  const model = timelineModel([entry], '2026-11-11', [
    { jobId: 9, jobName: '高频', jobType: 1, cron: '0 * * * * ?', bucket: 4, total: '15', failed: '1' },
    { jobId: 5, jobName: '低频', jobType: 0, cron: null, bucket: 5, total: 2, failed: 0 },
  ]);
  expect(model.names).toEqual(['低频', '高频']);
  expect(model.meta[1]).toEqual({ key: 'job:9', jobType: 1, cron: '0 * * * * ?' });
  expect(model.bucketRows[0]).toMatchObject({ row: 1, begin: 3600, end: 4500, total: 15, failed: 1 });
  expect(model.bucketRows[1].row).toBe(0);
});

it('窗口没有记录时保留全天任务行，并按全天顺序定位窗口明细', () => {
  const entry: TimelineEntry = { id: 1, jobId: 5, jobName: '低频', jobType: 0, cron: null, beginTime: '2026-11-11T12:00:00', endTime: '2026-11-11T12:00:01', durationMs: 1000, duration: 1, status: 2 };
  const bucket = { jobId: 9, jobName: '高频', jobType: 1, cron: '0 * * * * ?', bucket: 48, total: 50, failed: 1 };
  const day = { serverTime: '2026-11-11T12:00:00', entries: [entry], buckets: [bucket], stats: { total: 51, success: 50, failed: 1, finished: 51, avgDurationMs: 1000, maxDurationMs: 1000 } };
  const empty = timelineModel([], '2026-11-11', [], undefined, day);
  expect(empty.names).toEqual(['低频', '高频']);
  expect(empty.rows).toEqual([]);
  const model = timelineModel([{ ...entry, id: 2, jobId: 9, jobName: '高频' }], '2026-11-11', [], undefined, day);
  expect(model.names).toEqual(['低频', '高频']);
  expect(model.rows[0].row).toBe(1);
  expect(model.jobRows.get('job:9')).toBe(1);
  expect(model.meta[1]).toEqual({ key: 'job:9', jobType: 1, cron: bucket.cron });
});

it('任务从明细变为聚合后仍保持相同行顺序', () => {
  const entry: TimelineEntry = { id: 1, jobId: 5, jobName: '任务5', jobType: 0, cron: null, beginTime: '2026-11-11T12:00:00', endTime: null, durationMs: null, duration: null, status: 2 };
  const other = { ...entry, id: 2, jobId: 2, jobName: '任务2' };
  const bucket = { jobId: 2, jobName: '任务2', jobType: 0, cron: null, bucket: 48, total: 41, failed: 0 };
  const stats = { total: 42, success: 42, failed: 0, finished: 42, avgDurationMs: null, maxDurationMs: null };
  const before = { serverTime: '2026-11-11T12:00:00', entries: [entry, other], buckets: [], stats };
  const after = { ...before, entries: [entry], buckets: [bucket] };
  expect(timelineModel(before.entries, '2026-11-11', before.buckets, undefined, before).names).toEqual(['任务2', '任务5']);
  expect(timelineModel(after.entries, '2026-11-11', after.buckets, undefined, after).names).toEqual(['任务2', '任务5']);
});

it('计划任务加入时间轴，并过滤今天已过去的触发点', () => {
  const plan = { jobId: 9, jobName: '计划', jobType: 0, cron: '0 0 * * * ?', paused: true, start: 3600, end: 3600, count: 1, durationMs: 60000 };
  const today = timelineModel([], '2026-11-11', [], '2026-11-11T00:30:00', undefined, [plan]);
  expect(today.names).toEqual(['计划']);
  expect(today.planRows[0]).toMatchObject({ begin: 3600, end: 3660, plan: { paused: true } });
  expect(timelineModel([], '2026-11-11', [], '2026-11-11T01:30:00', undefined, [plan]).planRows).toEqual([]);
  expect(timelineModel([], '2026-11-12', [], '2026-11-11T23:00:00', undefined, [{ ...plan, start: 0, end: 0 }]).planRows).toHaveLength(1);
});

it('每分钟计划在全天及六小时视图分桶，放大到一小时显示明细', () => {
  const base = { jobId: 9, jobName: '计划', jobType: 0, cron: '0 * * * * ?', paused: false, count: 1, durationMs: 1000 };
  const plans = Array.from({ length: 1440 }, (_, index) => ({ ...base, start: index * 60, end: index * 60 }));
  const rows = timelineModel([], '2026-11-12', [], '2026-11-11T23:00:00', undefined, plans).planRows;
  const allDay = visiblePlanRows(rows, { start: 0, end: 86400 });
  expect(allDay).toHaveLength(96);
  expect(allDay[0].plan).toMatchObject({ start: 0, end: 900, count: 15 });
  const sixHours = visiblePlanRows(rows, { start: 14400, end: 36000 });
  expect(sixHours).toHaveLength(24);
  expect(sixHours.reduce((total, row) => total + row.plan.count, 0)).toBe(360);
  const oneHour = visiblePlanRows(rows, { start: 14400, end: 18000 });
  expect(oneHour).toHaveLength(60);
  expect(oneHour.every((row) => row.plan.start === row.plan.end)).toBe(true);
  expect(rows[0].plan.count).toBe(1);
});

it('聚合块透明度随次数递增且有下限', () => {
  expect(bucketOpacity(0, 0)).toBe(0.25);
  expect(bucketOpacity(1, 100)).toBeGreaterThan(0.25);
  expect(bucketOpacity(100, 100)).toBe(1);
  expect(bucketOpacity(200, 100)).toBe(1);
});

it('其他高频任务展开后，本行密度条的透明度保持不变', () => {
  const first = [{ row: 0, total: 2 }, { row: 0, total: 4 }];
  const second = [{ row: 1, total: 20 }, { row: 1, total: 40 }];
  expect(timelineDensityOpacities([...first, ...second]).slice(0, 2)).toEqual(timelineDensityOpacities(first));
  expect(timelineDensityOpacities(first)).toEqual([0.625, 1]);
});

it('当天的执行聚合块不会延伸到当前时刻之后', () => {
  const buckets = [48, 49].map((bucket) => ({ jobId: 9, jobName: '任务', jobType: 0, cron: null, bucket, total: 10, failed: 0 }));
  const rows = timelineModel([], '2026-11-11', buckets, '2026-11-11T12:07:00').bucketRows;
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ begin: 43200, end: 43620 });
});

it('点击明细打开对应执行记录，点击聚合块定位到包含该块的一小时窗口', () => {
  const entry: TimelineEntry = { id: 8, jobId: 5, jobName: '失败任务', jobType: 0, cron: null, beginTime: '2026-11-11T01:00:00', endTime: '2026-11-11T01:00:01', durationMs: 1000, duration: 1, status: 9 };
  const model = timelineModel([entry], '2026-11-11', [
    { jobId: 9, jobName: '高频', jobType: 0, cron: null, bucket: 0, total: 41, failed: 1 },
    { jobId: 9, jobName: '高频', jobType: 0, cron: null, bucket: 95, total: 41, failed: 0 },
  ]);
  expect(timelineClickTarget('执行记录', 0, model)).toEqual({ type: 'detail', entry });
  expect(timelineClickTarget('聚合执行', 0, model)).toEqual({ type: 'zoom', start: 0 });
  expect(timelineClickTarget('聚合执行', 1, model)).toEqual({ type: 'zoom', start: 82800 });
  expect(timelineClickTarget('执行记录', 4, model)).toBeNull();
  expect(timelineClickTarget('当前时刻', 0, model)).toBeNull();
});

it('统计卡片按已结束执行计算成功率，兼容字符串 Long 与空统计', () => {
  const cards = timelineStatCards({ total: '4', success: '2', failed: '1', finished: '3', avgDurationMs: '1500', maxDurationMs: 3000 });
  expect(cards.map((card) => card.value)).toEqual(['4', '2', '1', '66.7%', '1.5 秒', '3 秒']);
  expect(timelineStatCards({ total: 0, success: 0, failed: 0, finished: 0, avgDurationMs: null, maxDurationMs: null }).map((card) => card.value))
    .toEqual(['0', '0', '0', '—', '—', '—']);
  expect(timelineStatCards(null)[0]).toEqual({ label: '总执行', value: '—' });
});

it('缩放窗口转换为整数秒，平移保持宽度并限制边界', () => {
  expect(timelineZoomWindow(50, 50.1)).toEqual({ start: 43200, end: 43800 });
  expect(timelinePan(20, 30, 1000, 100)).toEqual({ start: 90, end: 100 });
  expect(timelinePan(20, 30, -1000, 100)).toEqual({ start: 0, end: 10 });
});

it('仅在较大窗口中折叠启用且未展开的高频任务', () => {
  expect(timelineCollapsed(200, true, false, 24)).toBe(false);
  expect(timelineCollapsed(201, true, false, 24)).toBe(true);
  expect(timelineCollapsed(1440, false, false, 24)).toBe(false);
  expect(timelineCollapsed(1440, true, true, 24)).toBe(false);
  expect(timelineCollapsed(1440, true, false, 0.5)).toBe(false);
  expect(timelineCollapsed(undefined, true, false, 24)).toBe(false);
});

it('折叠时将执行和计划汇总为密度桶，展开时不生成密度桶', () => {
  const entry: TimelineEntry = { id: 1, jobId: 5, jobName: '任务', jobType: 0, cron: '0 * * * * ?', beginTime: '2026-11-11T10:01:00', endTime: '2026-11-11T10:01:03', durationMs: 3000, duration: 3, status: 2 };
  const entries = [entry, { ...entry, id: 2, status: 9, beginTime: '2026-11-11T10:02:00' }];
  const plan = { jobId: 5, jobName: '任务', jobType: 0, cron: entry.cron, paused: false, start: 12 * 3600, end: 12 * 3600, durationMs: 3000, count: 1 };
  const model = timelineModel(entries, '2026-11-11', [], undefined, undefined, [plan, { ...plan, start: plan.start + 60, end: plan.end + 60 }]);
  expect(timelineDensity(model, [true])).toEqual([
    { row: 0, begin: 36000, end: 36900, total: 2, failed: 1, other: 0, anomalies: 0, planned: false },
    { row: 0, begin: 43200, end: 44100, total: 2, failed: 0, other: 0, anomalies: 0, planned: true },
  ]);
  expect(timelineDensity(model, [false])).toEqual([]);
  expect(timelineDensity(model, [true], 36300)[0].end).toBe(36300);
});

it('任务名中间省略并保留前后缀，常见 Cron 显示中文', () => {
  expect(middleEllipsis('A0-abcdefghijk-末尾', 10)).toBe('A0-ab…末尾');
  expect(describeTimelineCron('0 5 * * * ?')).toBe('每小时 :05');
  expect(describeTimelineCron('0 0/10 * * * ?')).toBe('每 10 分钟');
  expect(describeTimelineCron('0 5,15 8,20 * * ?')).toBe('每天 08:05、08:15、20:05、20:15');
  expect(describeTimelineCron('0 0 8 ? * MON')).toBe('0 0 8 ? * MON');
});

it('显示全部任务时补充空行并标识已暂停任务', () => {
  const task = { id: 42, name: 'A0-暂停', type: 0, cron: '0 5 * * * ?', paused: true };
  const day = { serverTime: '2026-11-11T12:00:00', entries: [], buckets: [], stats: { total: 0, success: 0, failed: 0, finished: 0, avgDurationMs: null, maxDurationMs: null }, tasks: [task] };
  const model = timelineModel([], '2026-11-11', [], day.serverTime, day);
  expect(model.names).toEqual(['A0-暂停']);
  expect(model.meta[0]).toMatchObject({ key: 'job:42', paused: true });
  expect(model.executionCount).toBe(0);
});

it('仅将窗口内有执行的任务视为非空行', () => {
  const entry: TimelineEntry = { id: 1, jobId: 5, jobName: '任务', jobType: 0, cron: null, beginTime: '2026-11-11T10:00:00', endTime: '2026-11-11T10:10:00', durationMs: 600000, duration: 600, status: 2 };
  const model = timelineModel([entry], '2026-11-11');
  expect(timelineExecutionRows(model, { start: 36000, end: 36600 }).has(0)).toBe(true);
  expect(timelineExecutionRows(model, { start: 36600, end: 37200 }).has(0)).toBe(false);
});

it('按注解分组可独立折叠，并支持名称、频次和下次时间排序', () => {
  const make = (id: number, jobName: string, cron: string): TimelineEntry => ({ id, jobId: id, jobName, jobType: 0, cron, beginTime: '2026-11-11T10:00:00', endTime: '2026-11-11T10:01:00', durationMs: 60000, duration: 60, status: 2 });
  const model = timelineModel([make(1, 'B', 'b'), make(2, 'A', 'a'), make(3, 'C', 'c')], '2026-11-11');
  const info = [{ id: 1, group: '同步', nextFireTime: '2026-11-12T10:00:00Z' }, { id: 2, group: '同步', nextFireTime: '2026-11-12T09:00:00Z' }, { id: 3, group: '', nextFireTime: null }];
  const rates = { a: 1440, b: 144, c: 20 };
  expect(arrangeTimeline(model, info, rates, 'id', false, new Set()).names).toEqual(['B', 'A', 'C']);
  expect(arrangeTimeline(model, info, rates, 'name', false, new Set()).names).toEqual(['A', 'B', 'C']);
  expect(arrangeTimeline(model, info, rates, 'next', false, new Set()).names).toEqual(['A', 'B', 'C']);
  expect(arrangeTimeline(model, info, rates, 'frequency', false, new Set()).names).toEqual(['A', 'B', 'C']);
  expect(arrangeTimeline(model, info, rates, 'id', true, new Set()).names).toEqual(['同步', 'B', 'A', '未分组', 'C']);
  const grouped = arrangeTimeline(model, info, rates, 'id', true, new Set(['同步']));
  expect(grouped.names).toEqual(['同步', '未分组', 'C']);
  expect(grouped.rows.map((row) => row.entry.id)).toEqual([3]);
  expect(grouped.jobRows.get('job:3')).toBe(2);
  expect(model.rows).toHaveLength(3);
});

it('时段内对任务去重，执行和计划重叠只计一次，并随窗口缩小细分', () => {
  const runs = [{ key: 'job:1', name: 'A', minutes: [480, 481, 484] }, { key: 'job:2', name: 'B', minutes: [481] }];
  const plans = [{ key: 'job:1', name: 'A', minutes: [481] }, { key: 'job:3', name: 'C', minutes: [481] }];
  const day = timelineActivityBins(runs, plans, { start: 0, end: 86400 });
  expect(day).toHaveLength(1); expect(day[0]).toMatchObject({ start: 28800, end: 29400, count: 3 });
  expect(timelineActivityBins([...runs, { key: 'job:4', name: 'D', minutes: [481] }], plans, { start: 0, end: 86400 })[0].count).toBe(4);
  expect(day[0].executed).toEqual(['A', 'B']); expect(day[0].planned).toEqual(['A', 'C']);
  expect(day[0].tasks).toEqual([{ key: 'job:1', name: 'A', executed: true }, { key: 'job:2', name: 'B', executed: true }, { key: 'job:3', name: 'C', executed: false }]);
  const hour = timelineActivityBins(runs, plans, { start: 28800, end: 32400 });
  expect(hour.map((bin) => bin.count)).toEqual([1, 3, 1]);
  expect(hour.map((bin) => bin.start)).toEqual([28800, 28860, 29040]);
  const sixHours = timelineActivityBins(runs, plans, { start: 28800, end: 50400 });
  expect(sixHours).toHaveLength(1); expect(sixHours[0].count).toBe(3);
});

it('未来计划统计显示真实触发点和空值，窄计划块与聚合块选择合适样式', () => {
  const cards = planStatCards({ total: '86400', tasks: 1, first: 0, last: 86399, avgDurationMs: 1234, maxDurationMs: 3000 });
  expect(cards.map((card) => card.value)).toEqual(['86,400', '1', '00:00', '23:59:59', '1.234 秒', '3 秒']);
  expect(planStatCards()[0].value).toBe('—');
  expect(planBlockStyle(7.9, false)).toBe('solid');
  expect(planBlockStyle(7.9, true)).toBe('solid');
  expect(planBlockStyle(8, true)).toBe('outline');
  expect(planBlockStyle(8, false)).toBe('dashed');
});

it('HTML 提示窗转义任务名并保留换行', () => {
  expect(timelineTooltipHtml(`<img src="x" onerror='x'>\nCron: *`)).toBe('&lt;img src=&quot;x&quot; onerror=&#39;x&#39;&gt;<br/>Cron: *');
});

it('任务提示显示类路径、备注和状态，流程不显示框架类路径', () => {
  const details = { id: 5, group: '', nextFireTime: null, clazzPath: 'com.example.Job', jobDesc: '<备注>', status: false };
  const meta = { key: 'job:5', jobType: 0, cron: '0 * * * * ?' };
  const text = timelineTaskTooltip('任务', meta, details);
  expect(text).toContain('任务 ID：5\n类型：普通任务');
  expect(text).toContain('调度状态：已暂停\n类路径：com.example.Job\n备注：<备注>');
  expect(timelineTooltipHtml(text)).toContain('备注：&lt;备注&gt;');
  expect(timelineTaskTooltip('流程', { ...meta, jobType: 1 }, details)).not.toContain('类路径');
  expect(timelineTaskTooltip('任务', meta)).toContain('类路径：未获取\n备注：未获取');
  expect(timelineTaskTooltip('分组', { ...meta, groupHeader: true })).toBe('分组');
});

it('折叠密度条保留明细和聚合桶的异常次数', () => {
  const entry: TimelineEntry = { id: 1, jobId: 5, jobName: '任务', jobType: 0, cron: null, beginTime: '2026-11-11T10:01:00', endTime: '2026-11-11T10:01:03', durationMs: 3000, duration: 3, status: 2, durationAnomaly: true };
  const bucket = { jobId: 5, jobName: '任务', jobType: 0, cron: null, bucket: 40, total: 8, failed: 0, durationAnomalies: '2' };
  const model = timelineModel([entry], '2026-11-11', [bucket]);
  expect(timelineDensity(model, [true])[0]).toMatchObject({ total: 9, anomalies: 3 });
  expect(timelineDensity(model, [false])).toEqual([]);
});
