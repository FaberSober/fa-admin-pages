import dayjs from 'dayjs';
import { formatJobCount, formatJobDuration, parseJobLong } from '../jobStatistics';
import type { Admin } from '@features/fa-admin-pages/types';
import { executionStates, parseExecutionTime } from '../flow/flowExecutionTimeline';

type LongValue = string | number | null | undefined;
export type TimelineEntry = {
  id: number; jobId: number | null; jobName: string | null; jobType: number | null; cron: string | null; beginTime: string; endTime: string | null;
  durationMs: number | null; duration: number | null; status: number; crossDay?: boolean; durationAnomaly?: boolean; baselineDurationMs?: number | string | null; baselineSamples?: number | null;
};
/** 后端 Long 可能以字符串传输。finished 为已结束执行数，用作成功率分母。 */
export type TimelineStats = { total: LongValue; success: LongValue; failed: LongValue; finished: LongValue; avgDurationMs: LongValue; maxDurationMs: LongValue };
/** 高频任务的 15 分钟聚合桶；bucket 为当天第几个 15 分钟（0–95）。 */
export type TimelineBucket = { jobId: number; jobName: string | null; jobType: number | null; cron: string | null; bucket: number; total: LongValue; failed: LongValue; durationAnomalies?: LongValue };
/** entries 为当前窗口内未聚合任务的明细，buckets 为窗口内高频任务的聚合；stats 始终按整天统计。 */
export type JobActivity = { key: string; name: string; minutes: number[] };
export type TimelineResult = { serverTime: string; entries: TimelineEntry[]; buckets?: TimelineBucket[]; stats: TimelineStats; frequencies?: Record<string, number>; tasks?: TimelineTask[]; activity?: JobActivity[] };
export type TimelineGroupInfo = { id: number; group: string; nextFireTime: string | null; clazzPath?: string | null; jobDesc?: string | null; status?: boolean | null };
export function timelineTaskTooltip(name: string, meta: { key: string; jobType: number | null; cron: string | null; node?: Admin.JobFlowNodeRun; nodeLabel?: string; groupHeader?: boolean } | undefined, details?: TimelineGroupInfo) {
  if (meta?.groupHeader) return name;
  if (meta?.node) return `${name}\n状态：${meta.nodeLabel ?? '未知状态'}\n类路径：${meta.node.clazzPath || '未记录'}`;
  const id = meta?.key.startsWith('job:') ? meta.key.slice(4) : null;
  const lines = [name];
  if (id) lines.push(`任务 ID：${id}`);
  if (meta?.jobType != null) lines.push(`类型：${meta.jobType === 1 ? '任务流' : '普通任务'}`);
  lines.push(`Cron：${meta?.cron || '无 Cron 信息'}`);
  if (details?.status != null) lines.push(`调度状态：${details.status ? '已启用' : '已暂停'}`);
  if (meta?.jobType !== 1 && id) lines.push(`类路径：${details ? details.clazzPath || '未记录' : '未获取'}`);
  if (id) lines.push(`备注：${details ? details.jobDesc || '无' : '未获取'}`);
  return lines.join('\n');
}
export type TimelineSort = 'id' | 'name' | 'next' | 'frequency';
export type TimelineTask = { id: number; name: string | null; type: number | null; cron: string | null; paused: boolean };
export type TimelineFilter = { type?: number; status?: number; keyword?: string; showAll?: boolean };
export type PlanStats = { total: LongValue; tasks: number; first: number | null; last: number | null; avgDurationMs: LongValue; maxDurationMs: LongValue };
export type PlanItem = { jobId: number; jobName: string | null; jobType: number | null; cron: string | null; paused: boolean; start: number; end: number; durationMs: number | string | null; count: number };
/** 时间窗口（当天第几秒）；全天时不传，由后端按整天处理。 */
export type TimelineWindowParams = { windowStart?: number; windowEnd?: number };
export const BUCKET_SECONDS = 900;
export const TIMELINE_ROW_HEIGHT = 44;

/** 大任务列表只绘制可见行，滚动容器仍保留完整高度。 */
export function timelineVisibleRows(total: number, scrollTop: number, viewportHeight: number, rowHeight = TIMELINE_ROW_HEIGHT) {
  if (total <= 300) return { start: 0, end: total, offset: 0, virtual: false };
  const safeHeight = Math.max(rowHeight, viewportHeight);
  const safeScroll = Math.max(0, Math.min(scrollTop, Math.max(0, total * rowHeight + 36 - safeHeight)));
  const start = Math.min(total - 1, Math.floor(safeScroll / rowHeight));
  const end = Math.min(total, start + Math.ceil(safeHeight / rowHeight) + 2);
  return { start, end, offset: safeScroll - start * rowHeight, virtual: true };
}

/** 聚合块居于一小时窗口中，靠近当天边界时限制在有效范围内。 */
export function bucketDetailWindow(bucket: number) {
  return timelineWindow(1, bucket * BUCKET_SECONDS - 1800 + BUCKET_SECONDS / 2);
}

export const timelineTypeOptions = [{ label: '普通任务', value: 0 }, { label: '任务流', value: 1 }];
export const timelineStatusOptions = [
  { label: '成功', value: 2 }, { label: '失败', value: 9 }, { label: '执行中', value: 1 },
  { label: '停止中', value: 3 }, { label: '已停止', value: 7 }, { label: '未确认', value: 8 },
];

export function timelineStatCards(stats?: TimelineStats | null) {
  const success = parseJobLong(stats?.success);
  const finished = parseJobLong(stats?.finished);
  const rate = success !== undefined && finished ? `${Number((Number(success) * 100 / Number(finished)).toFixed(1))}%` : '—';
  return [
    { label: '总执行', value: formatJobCount(stats?.total) },
    { label: '成功', value: formatJobCount(stats?.success) },
    { label: '失败', value: formatJobCount(stats?.failed) },
    { label: '成功率', value: rate },
    { label: '平均耗时', value: formatJobDuration(stats?.avgDurationMs) },
    { label: '最长耗时', value: formatJobDuration(stats?.maxDurationMs) },
  ];
}
export function planStatCards(stats?: PlanStats | null) {
  const time = (second?: number | null) => second == null ? '—' : `${String(Math.floor(second / 3600)).padStart(2, '0')}:${String(Math.floor(second % 3600 / 60)).padStart(2, '0')}${second % 60 ? `:${String(second % 60).padStart(2, '0')}` : ''}`;
  return [
    { label: '计划次数', value: formatJobCount(stats?.total) },
    { label: '涉及任务', value: formatJobCount(stats?.tasks) },
    { label: '首次触发', value: time(stats?.first) },
    { label: '末次触发', value: time(stats?.last) },
    { label: '预计平均', value: formatJobDuration(stats?.avgDurationMs) },
    { label: '预计最长', value: formatJobDuration(stats?.maxDurationMs) },
  ];
}

export function planBlockStyle(width: number, aggregated: boolean) {
  return width < 8 ? 'solid' : aggregated ? 'outline' : 'dashed';
}

export function timelineModel(entries: TimelineEntry[], date: string, buckets: TimelineBucket[] = [], now?: string, fullDay?: TimelineResult, plans: PlanItem[] = []) {
  const start = dayjs(`${date}T00:00:00`);
  const names: string[] = [];
  /** 每个 Y 轴行的类型与 cron，明细行和聚合行共用。 */
  const meta: { key: string; jobType: number | null; cron: string | null; paused?: boolean; groupHeader?: boolean; node?: Admin.JobFlowNodeRun; nodeLabel?: string }[] = [];
  const groups = new Map<string, number>();
  const rowOf = (key: string, name: string, jobType: number | null, cron: string | null) => {
    let row = groups.get(key);
    if (row === undefined) {
      row = names.length;
      groups.set(key, row);
      names.push(name);
      meta.push({ key, jobType, cron });
    }
    return row;
  };
  const current = now && dayjs(now).format('YYYY-MM-DD') === date ? dayjs(now).hour() * 3600 + dayjs(now).minute() * 60 + dayjs(now).second() : -1;
  const activePlans = plans.filter((plan) => plan.end > plan.start ? plan.end > current : plan.start > current);
  const seedMap = new Map<string, { id: number | null; key: string; name: string; jobType: number | null; cron: string | null }>();
  const seed = (id: number | null, key: string, name: string, jobType: number | null, cron: string | null) => {
    if (!seedMap.has(key)) seedMap.set(key, { id, key, name, jobType, cron });
  };
  for (const entry of fullDay?.entries ?? entries) seed(entry.jobId, entry.jobId == null ? `log:${entry.id}` : `job:${entry.jobId}`,
    entry.jobName || (entry.jobId == null ? `记录 #${entry.id}` : `任务 #${entry.jobId}`), entry.jobType, entry.cron);
  for (const bucket of fullDay?.buckets ?? buckets) seed(bucket.jobId, `job:${bucket.jobId}`, bucket.jobName || `任务 #${bucket.jobId}`, bucket.jobType, bucket.cron);
  const executionKeys = new Set(seedMap.keys());
  for (const entry of entries) executionKeys.add(entry.jobId == null ? `log:${entry.id}` : `job:${entry.jobId}`);
  for (const bucket of buckets) if (current < 0 || bucket.bucket * BUCKET_SECONDS <= current) executionKeys.add(`job:${bucket.jobId}`);
  for (const plan of activePlans) seed(plan.jobId, `job:${plan.jobId}`, plan.jobName || `任务 #${plan.jobId}`, plan.jobType, plan.cron);
  const tasks = fullDay?.tasks ?? [];
  for (const task of tasks) seed(task.id, `job:${task.id}`, task.name || `任务 #${task.id}`, task.type, task.cron);
  const paused = new Map(tasks.map((task) => [`job:${task.id}`, task.paused]));
  const seeds = Array.from(seedMap.values());
  seeds.sort((a, b) => (a.id ?? Number.MAX_SAFE_INTEGER) - (b.id ?? Number.MAX_SAFE_INTEGER) || a.key.localeCompare(b.key));
  seeds.forEach((seed) => { const row = rowOf(seed.key, seed.name, seed.jobType, seed.cron); if (paused.has(seed.key)) meta[row].paused = paused.get(seed.key); });
  const rows = entries.map((entry) => {
    const row = rowOf(entry.jobId == null ? `log:${entry.id}` : `job:${entry.jobId}`,
      entry.jobName || (entry.jobId == null ? `记录 #${entry.id}` : `任务 #${entry.jobId}`), entry.jobType, entry.cron);
    const begin = Math.max(0, Math.min(86400, dayjs(entry.beginTime).diff(start, 'second')));
    const running = entry.status === 1 || entry.status === 3;
    const endTime = running ? now : entry.endTime;
    const end = endTime ? Math.max(begin, Math.min(86400, dayjs(endTime).diff(start, 'second'))) : begin;
    return { entry, row, begin, end, running };
  });
  const bucketRows = buckets.filter((bucket) => current < 0 || bucket.bucket * BUCKET_SECONDS <= current).map((bucket) => {
    const row = rowOf(`job:${bucket.jobId}`, bucket.jobName || `任务 #${bucket.jobId}`, bucket.jobType, bucket.cron);
    const total = Number(parseJobLong(bucket.total) ?? 0);
    const failed = Number(parseJobLong(bucket.failed) ?? 0);
    const begin = bucket.bucket * BUCKET_SECONDS;
    const end = current < 0 ? begin + BUCKET_SECONDS : Math.min(begin + BUCKET_SECONDS, current);
    return { bucket, row, begin, end, total, failed };
  });
  const planRows = activePlans.map((plan) => {
    const row = rowOf(`job:${plan.jobId}`, plan.jobName || `任务 #${plan.jobId}`, plan.jobType, plan.cron);
    const begin = Math.max(plan.start, current);
    const duration = Math.max(0, Number(plan.durationMs) || 0) / 1000;
    return { plan, row, begin, end: Math.min(86400, plan.end > plan.start ? plan.end : begin + duration) };
  });
  return { names, meta, rows, bucketRows, planRows, jobRows: groups, executionCount: executionKeys.size };
}

export function timelineClickTarget(seriesName: string, dataIndex: number, model: ReturnType<typeof timelineModel>) {
  if (seriesName === '执行记录') {
    const entry = model.rows[dataIndex]?.entry;
    return entry ? { type: 'detail' as const, entry } : null;
  }
  if (seriesName === '聚合执行') {
    const bucket = model.bucketRows[dataIndex]?.bucket;
    return bucket ? { type: 'zoom' as const, start: bucketDetailWindow(bucket.bucket).start } : null;
  }
  return null;
}

export function sliceTimelineModel(model: ReturnType<typeof timelineModel>, start: number, end: number) {
  const inView = (row: { row: number }) => row.row >= start && row.row < end;
  return {
    ...model,
    names: model.names.slice(start, end),
    meta: model.meta.slice(start, end),
    rows: model.rows.filter(inView).map((row) => ({ ...row, row: row.row - start })),
    bucketRows: model.bucketRows.filter(inView).map((row) => ({ ...row, row: row.row - start })),
    planRows: model.planRows.filter(inView).map((row) => ({ ...row, row: row.row - start })),
  };
}

/** 根据可见窗口聚合密集计划，避免全天计划点相互覆盖。 */
export function visiblePlanRows(rows: ReturnType<typeof timelineModel>['planRows'], window: { start: number; end: number }) {
  const visible = rows.filter((row) => row.begin < window.end && row.end >= window.start);
  const counts = new Map<number, number>();
  for (const row of visible) {
    if (row.plan.end === row.plan.start) counts.set(row.plan.jobId, (counts.get(row.plan.jobId) ?? 0) + 1);
  }
  const limit = window.end - window.start <= 3600 ? 60 : 40;
  const result: typeof rows = [];
  const groups = new Map<string, (typeof rows)[number]>();
  for (const row of visible) {
    if (row.plan.end > row.plan.start || (counts.get(row.plan.jobId) ?? 0) <= limit) {
      result.push(row);
      continue;
    }
    const bucket = Math.floor(row.begin / BUCKET_SECONDS);
    const key = `${row.plan.jobId}:${bucket}`;
    const existing = groups.get(key);
    if (existing) {
      existing.begin = Math.min(existing.begin, row.begin);
      existing.plan.start = existing.begin;
      existing.plan.count += 1;
    } else {
      const begin = row.begin;
      const end = Math.min((bucket + 1) * BUCKET_SECONDS, window.end);
      groups.set(key, { ...row, begin, end, plan: { ...row.plan, start: begin, end, count: 1 } });
    }
  }
  return [...result, ...groups.values()];
}

/** 聚合块透明度：次数越多越深，最小 0.25，保证少量记录仍可见。 */
export function bucketOpacity(total: number, maxTotal: number) {
  return maxTotal > 0 ? 0.25 + 0.75 * Math.min(1, total / maxTotal) : 0.25;
}

/** 密度深浅按任务行计算，其他任务展开或滚动时不改变本行颜色。 */
export function timelineDensityOpacities(items: { row: number; total: number }[]) {
  const maxima = new Map<number, number>();
  for (const item of items) maxima.set(item.row, Math.max(maxima.get(item.row) ?? 0, item.total));
  return items.map((item) => bucketOpacity(item.total, maxima.get(item.row) ?? 0));
}

export function timelineZoomWindow(start: number, end: number) {
  const from = Math.round(start * 864);
  const to = Math.round(end * 864);
  return timelineWindow((to - from) / 3600, from);
}

export function timelinePan(start: number, end: number, delta: number, width: number) {
  const span = end - start;
  const next = Math.max(0, Math.min(100 - span, start + delta / Math.max(1, width) * span));
  return { start: next, end: next + span };
}

export function timelineWindow(hours: number, offset: number) {
  const width = Math.max(600, Math.min(86400, Math.round(hours * 3600)));
  const start = Math.max(0, Math.min(86400 - width, Math.round(offset)));
  return { start, end: start + width };
}

export function timelineRangeOffset(hours: number, offset: number) {
  return hours === 24 ? offset : timelineWindow(hours, offset).start;
}

export function timelineCollapsed(frequency: number | undefined, enabled: boolean, expanded: boolean, hours: number) {
  return enabled && !expanded && hours >= 1 && frequency != null && frequency > 200;
}

/** 折叠时按 15 分钟汇总实际记录和计划，不填充没有数据的时段。 */
export function timelineDensity(model: ReturnType<typeof timelineModel>, collapsed: boolean[], current = -1) {
  type Density = { row: number; begin: number; end: number; total: number; failed: number; other: number; anomalies: number; planned: boolean };
  const groups = new Map<string, Density>();
  const add = (row: number, begin: number, end: number, total: number, failed: number, other: number, anomalies: number, planned: boolean) => {
    if (!collapsed[row] || total <= 0) return;
    const bucket = Math.min(95, Math.floor(begin / BUCKET_SECONDS));
    const key = `${row}:${bucket}:${planned}`;
    const existing = groups.get(key);
    if (existing) { existing.total += total; existing.failed += failed; existing.other += other; existing.anomalies += anomalies; existing.end = Math.max(existing.end, !planned && current >= 0 ? Math.min(end, current) : end); }
    else groups.set(key, { row, begin: planned && current >= 0 ? Math.max(bucket * BUCKET_SECONDS, current) : bucket * BUCKET_SECONDS, end: !planned && current >= 0 ? Math.min(end, current) : end, total, failed, other, anomalies, planned });
  };
  for (const row of model.rows) add(row.row, row.begin, Math.min(86400, (Math.floor(row.begin / BUCKET_SECONDS) + 1) * BUCKET_SECONDS), 1, row.entry.status === 9 ? 1 : 0, row.entry.status !== 2 && row.entry.status !== 9 ? 1 : 0, row.entry.durationAnomaly ? 1 : 0, false);
  for (const row of model.bucketRows) add(row.row, row.begin, row.end, row.total, row.failed, 0, Number(parseJobLong(row.bucket.durationAnomalies) ?? 0), false);
  for (const row of model.planRows) add(row.row, row.begin, Math.min(86400, (Math.floor(row.begin / BUCKET_SECONDS) + 1) * BUCKET_SECONDS), row.plan.count, 0, 0, 0, true);
  return [...groups.values()];
}

/** 常见 Quartz 表达式转中文；不认识的表达式保持原样。 */
export function describeTimelineCron(value: string | null) {
  if (!value) return '无 Cron 信息';
  const parts = value.trim().split(/\s+/);
  if (parts.length !== 6 && parts.length !== 7) return value;
  const [second, minute, hour, day, month, week, year] = parts;
  if (second !== '0' || day !== '*' || month !== '*' || week !== '?' || (year && year !== '*')) return value;
  const step = minute.match(/^(?:\*|0)\/(\d+)$/);
  if (hour === '*' && step && Number(step[1]) > 0 && Number(step[1]) < 60) return `每 ${Number(step[1])} 分钟`;
  if (hour === '*' && /^\d+$/.test(minute) && Number(minute) < 60) return `每小时 :${minute.padStart(2, '0')}`;
  if (/^\d+(,\d+)*$/.test(minute) && /^\d+(,\d+)*$/.test(hour)) {
    const minutes = minute.split(',').map(Number); const hours = hour.split(',').map(Number);
    if (minutes.some((n) => n > 59) || hours.some((n) => n > 23)) return value;
    return `每天 ${hours.flatMap((h) => minutes.map((m) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`)).join('、')}`;
  }
  return value;
}

export function middleEllipsis(value: string, max = 22) {
  const chars = Array.from(value);
  const width = (char: string) => char.codePointAt(0)! > 255 ? 2 : 1;
  if (chars.reduce((sum, char) => sum + width(char), 0) <= max) return value;
  const take = (items: string[], budget: number) => {
    const result: string[] = [];
    for (const char of items) { const size = width(char); if (budget < size) break; result.push(char); budget -= size; }
    return result.join('');
  };
  return `${take(chars, Math.ceil((max - 1) / 2))}…${Array.from(take([...chars].reverse(), Math.floor((max - 1) / 2))).reverse().join('')}`;
}

/** 返回当前窗口内有执行记录的任务行。 */
export function timelineExecutionRows(model: ReturnType<typeof timelineModel>, window: { start: number; end: number }) {
  const rows = model.rows.filter((item) => item.begin < window.end && (item.end > window.start || (item.begin === item.end && item.begin >= window.start)));
  const buckets = model.bucketRows.filter((item) => item.begin < window.end && item.end > window.start);
  return new Set([...rows, ...buckets].map((item) => item.row));
}

/** 分组与排序只调整显示行，不改变任务数据或统计。 */
export function arrangeTimeline(model: ReturnType<typeof timelineModel>, info: TimelineGroupInfo[], frequencies: Record<string, number>, sort: TimelineSort, groupEnabled: boolean, closed: Set<string>) {
  const byId = new Map(info.map((item) => [`job:${item.id}`, item]));
  const order = model.names.map((_, index) => index);
  const numeric = (a: number | undefined, b: number | undefined, descending = false) => {
    if (a == null) return b == null ? 0 : 1;
    if (b == null) return -1;
    return descending ? b - a : a - b;
  };
  order.sort((a, b) => {
    const first = model.meta[a]; const second = model.meta[b];
    if (sort === 'name') return model.names[a].localeCompare(model.names[b], 'zh-CN') || a - b;
    if (sort === 'next') {
      const next = (key: string) => { const value = byId.get(key)?.nextFireTime; const time = value ? Date.parse(value) : NaN; return Number.isNaN(time) ? undefined : time; };
      return numeric(next(first.key), next(second.key)) || a - b;
    }
    if (sort === 'frequency') return numeric(first.cron ? frequencies[first.cron] : undefined, second.cron ? frequencies[second.cron] : undefined, true) || a - b;
    return a - b;
  });
  const groups = new Map<string, number[]>();
  if (groupEnabled) for (const index of order) {
    const group = byId.get(model.meta[index].key)?.group || '';
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group)!.push(index);
  }
  const names: string[] = []; const meta: typeof model.meta = []; const mapping = new Map<number, number>();
  const append = (index: number) => { mapping.set(index, names.length); names.push(model.names[index]); meta.push(model.meta[index]); };
  if (groupEnabled) for (const [group, indices] of groups) {
    names.push(group || '未分组'); meta.push({ key: `group:${group}`, jobType: null, cron: null, groupHeader: true });
    if (!closed.has(group)) indices.forEach(append);
  } else order.forEach(append);
  const remap = <T extends { row: number }>(items: T[]) => items.flatMap((item) => {
    const row = mapping.get(item.row); return row == null ? [] : [{ ...item, row }];
  });
  const jobRows = new Map<string, number>();
  for (const [key, index] of model.jobRows) { const row = mapping.get(index); if (row != null) jobRows.set(key, row); }
  return { ...model, names, meta, rows: remap(model.rows), bucketRows: remap(model.bucketRows), planRows: remap(model.planRows), jobRows };
}

/** 在所属任务行后插入选中执行的节点，保留原有任务统计和排序。 */
export function expandFlowTimeline(model: ReturnType<typeof timelineModel>, entry: TimelineEntry | null, nodes: Admin.JobFlowNodeRun[], date: string, now: string) {
  const parent = entry && model.rows.find((row) => row.entry.id === entry.id);
  if (!parent) return { ...model, nodeRows: [] as { row: number; begin: number; end: number; node: Admin.JobFlowNodeRun }[] };
  const index = parent.row + 1;
  const names = [...model.names]; const meta = [...model.meta];
  names.splice(index, 0, ...nodes.map((node) => node.nodeName || node.nodeId));
  meta.splice(index, 0, ...nodes.map((node) => ({ key: `node:${node.id}`, jobType: null, cron: null, node, nodeLabel: executionStates[node.status] ?? '未知状态' })));
  const shift = <T extends { row: number }>(items: T[]) => items.map((item) => ({ ...item, row: item.row >= index ? item.row + nodes.length : item.row }));
  const dayStart = dayjs(`${date}T00:00:00`).valueOf();
  const dayEnd = dayjs(`${date}T00:00:00`).add(1, 'day').valueOf();
  const nodeRows = nodes.flatMap((node, offset) => {
    const begin = parseExecutionTime(node.beginTime);
    if (begin == null) return [];
    const finish = parseExecutionTime(node.endTime) ?? (node.status === 20 || node.status === 30 ? parseExecutionTime(now) : begin) ?? begin;
    if (begin >= dayEnd || finish < dayStart) return [];
    return [{ row: index + offset, begin: Math.max(0, (begin - dayStart) / 1000), end: Math.max(0, Math.min(86400, (finish - dayStart) / 1000)), node }];
  });
  const jobRows = new Map([...model.jobRows].map(([key, row]) => [key, row >= index ? row + nodes.length : row]));
  return { ...model, names, meta, rows: shift(model.rows), bucketRows: shift(model.bucketRows), planRows: shift(model.planRows), jobRows, nodeRows };
}

/** 每个时段内按任务去重，执行与计划同时存在时仅计一个任务。 */
export function timelineActivityBins(executions: JobActivity[], plans: JobActivity[], window: { start: number; end: number }) {
  const step = window.end - window.start <= 3600 ? 60 : window.end - window.start <= 21600 ? 300 : 600;
  const bins = new Map<number, { start: number; end: number; executed: Map<string, string>; planned: Map<string, string> }>();
  const add = (items: JobActivity[], kind: 'executed' | 'planned') => {
    for (const item of items) for (const minute of item.minutes) {
      const second = minute * 60;
      if (second >= window.end || second + 60 <= window.start) continue;
      const start = Math.floor(second / step) * step;
      if (!bins.has(start)) bins.set(start, { start, end: start + step, executed: new Map(), planned: new Map() });
      bins.get(start)![kind].set(item.key, item.name);
    }
  };
  add(executions, 'executed'); add(plans, 'planned');
  return [...bins.values()].sort((a, b) => a.start - b.start).map((bin) => ({
    start: Math.max(window.start, bin.start), end: Math.min(window.end, bin.end),
    executed: [...bin.executed.values()], planned: [...bin.planned.values()],
    count: new Set([...bin.executed.keys(), ...bin.planned.keys()]).size,
    tasks: [
      ...[...bin.executed].map(([key, name]) => ({ key, name, executed: true })),
      ...[...bin.planned].filter(([key]) => !bin.executed.has(key)).map(([key, name]) => ({ key, name, executed: false })),
    ],
  }));
}

/** 提示窗以 HTML 渲染时保留文本内容并转义用户提供的任务名。 */
export function timelineTooltipHtml(value: string) {
  const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '\n': '<br/>' };
  return value.replace(/[&<>"'\n]/g, (character) => entities[character]);
}
