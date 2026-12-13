import * as echarts from '@features/fa-admin-pages/components/echarts/runtime';
import dayjs from 'dayjs';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Empty, Segmented, Select, Slider, Spin, Switch, theme } from 'antd';
import { jobApi } from '@features/fa-admin-pages/services';
import type { Admin } from '@features/fa-admin-pages/types';
import { startFlowRunPolling } from '../../flow/flowRunPolling';
import { executionStates, getNodeDurationMs } from '../../flow/flowExecutionTimeline';
import { arrangeTimeline, expandFlowTimeline, bucketOpacity, describeTimelineCron, middleEllipsis, sliceTimelineModel, timelineClickTarget, timelineCollapsed, timelineDensity, timelineDensityOpacities, timelineExecutionRows, timelineModel, planBlockStyle, timelinePan, timelineRangeOffset, timelineTaskTooltip, timelineTooltipHtml, timelineZoomWindow, timelineVisibleRows, timelineWindow, TIMELINE_ROW_HEIGHT, visiblePlanRows, type JobActivity, type PlanItem, type PlanStats, type TimelineEntry, type TimelineGroupInfo, type TimelineResult, type TimelineSort } from '../timeline';
import { jobLogDurationPlaceholder } from '../../jobStatistics';
import JobTimelineDetail from './JobTimelineDetail';
import JobActivityBar from './JobActivityBar';

type Props = { planStats?: PlanStats; planVisible: boolean; planActivity: JobActivity[]; groups: TimelineGroupInfo[]; groupError: boolean; date: string; selectedDate: string; loading: boolean; emptyPending: boolean; result: TimelineResult; receivedAt: number; fullDayResult?: TimelineResult; fullDayReceivedAt?: number; plans: PlanItem[]; frequencies?: Record<string, number>; hours: number; offset: number; highlightJobId?: number; onWindowChange: (hours: number, offset: number) => void };
const timeLabel = (seconds: number) => `${String(Math.floor(seconds / 3600)).padStart(2, '0')}:${String(Math.floor(seconds % 3600 / 60)).padStart(2, '0')}`;
const statusText: Record<number, string> = { 1: '执行中', 2: '成功', 3: '停止中', 7: '已停止', 8: '未确认', 9: '失败' };

export default function JobTimeline({ planStats, planVisible, planActivity, groups, groupError, date, selectedDate, loading, emptyPending, result, receivedAt, fullDayResult, fullDayReceivedAt, plans, frequencies, hours, offset, highlightJobId, onWindowChange }: Props) {
  const element = useRef<HTMLDivElement>(null);
  const plotElement = useRef<HTMLDivElement>(null);
  const { token } = theme.useToken();
  // 拖动滑块时只更新本地位置，松手后才通知父组件重新请求
  const [dragging, setDragging] = useState<number | null>(null);
  const [groupEnabled, setGroupEnabled] = useState(false);
  const [closedGroups, setClosedGroups] = useState<Set<string>>(() => new Set());
  const [sort, setSort] = useState<TimelineSort>('id');
  const [compact, setCompact] = useState(false);
  const [collapseHigh, setCollapseHigh] = useState(true);
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
  const [detail, setDetail] = useState<TimelineEntry | null>(null);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [flow, setFlow] = useState<TimelineEntry | null>(null);
  const [flowRun, setFlowRun] = useState<Admin.JobFlowRun | null>(null);
  const [flowError, setFlowError] = useState(false);
  const [flowRetry, setFlowRetry] = useState(0);
  const hovered = useRef(false);
  const zoomTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeZoom = useRef<{ start: number; end: number } | null>(null);
  const moved = useRef(false);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const updateClock = useRef<() => void>(() => {});
  const [now, setNow] = useState(result.serverTime);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [scrollTop, setScrollTop] = useState(0);
  const [plotHeight, setPlotHeight] = useState(600);
  const onWindowChangeRef = useRef(onWindowChange);
  onWindowChangeRef.current = onWindowChange;
  useEffect(() => { if (zoomTimer.current) clearTimeout(zoomTimer.current); activeZoom.current = null; setDetail(null); setDetailId(null); setFlow(null); if (plotElement.current) plotElement.current.scrollTop = 0; setScrollTop(0); }, [selectedDate]);
  useEffect(() => {
    setFlowRun(null); setFlowError(false);
    if (!flow || flow.jobId == null) return;
    return startFlowRunPolling({ read: (signal) => jobApi.flowRun(flow.id, signal, flow.jobId!).then((response) => { if (response.status !== 200 || !response.data) throw new Error('流程记录不存在'); return response.data; }), onResult: setFlowRun, onError: () => setFlowError(true) });
  }, [flow, flowRetry]);
  const window = timelineWindow(hours, dragging ?? offset);
  const shown = window.start;
  const plotResult = dragging !== null && fullDayResult ? fullDayResult : result;
  const plotReceivedAt = plotResult === fullDayResult ? fullDayReceivedAt ?? receivedAt : receivedAt;
  const hasRunning = plotResult.entries.some((entry) => entry.status === 1 || entry.status === 3);
  useEffect(() => {
    const base = dayjs(plotResult.serverTime);
    const update = () => { if (!hovered.current) setNow(base.add(Date.now() - plotReceivedAt, 'millisecond').format('YYYY-MM-DDTHH:mm:ss')); };
    updateClock.current = update;
    update();
    if (!hasRunning && plans.length === 0) return;
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [plotResult.serverTime, plotReceivedAt, hasRunning, plans.length]);
  useEffect(() => {
    if (!globalThis.matchMedia) return;
    const media = globalThis.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  const baseModel = useMemo(() => timelineModel(plotResult.entries, date, plotResult.buckets, now, fullDayResult ?? plotResult, plans), [plotResult, date, now, fullDayResult, plans]);
  const frequencyMap = { ...fullDayResult?.frequencies, ...result.frequencies, ...frequencies };
  const model = expandFlowTimeline(arrangeTimeline(baseModel, groups, frequencyMap, sort, groupEnabled, closedGroups), flow, flowRun?.nodes ?? [], date, now);
  const { names, executionCount } = model;
  const collapsed = model.meta.map((item) => timelineCollapsed(item.cron ? frequencyMap[item.cron] : undefined, collapseHigh, expanded.has(item.key), hours));
  const rowHeight = compact ? 34 : TIMELINE_ROW_HEIGHT;
  const visible = timelineVisibleRows(names.length, scrollTop, plotHeight, rowHeight);
  const highlightedIndex = highlightJobId == null ? undefined : model.jobRows.get(`job:${highlightJobId}`);
  useEffect(() => {
    if (highlightedIndex == null || names.length <= 300 || !plotElement.current) return;
    plotElement.current.scrollTop = highlightedIndex * rowHeight;
    setScrollTop(plotElement.current.scrollTop);
  }, [date, highlightJobId, highlightedIndex, names.length, rowHeight]);
  useEffect(() => {
    const plot = plotElement.current;
    if (!plot) return;
    const update = () => setPlotHeight(plot.clientHeight);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(plot);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const target = element.current;
    return () => { if (zoomTimer.current) clearTimeout(zoomTimer.current); if (target) echarts.getInstanceByDom(target)?.dispose(); };
  }, []);
  useEffect(() => {
    if (!element.current) return;
    const chart = echarts.getInstanceByDom(element.current) ?? echarts.init(element.current);
    const originalModel = sliceTimelineModel(model, visible.start, visible.end);
    const visibleCollapsed = collapsed.slice(visible.start, visible.end);
    const visibleModel = { ...originalModel, rows: originalModel.rows.filter((row) => !visibleCollapsed[row.row]), bucketRows: originalModel.bucketRows.filter((row) => !visibleCollapsed[row.row]), planRows: originalModel.planRows.filter((row) => !visibleCollapsed[row.row]) };
    const { names, meta, rows, bucketRows } = visibleModel;
    const taskDetails = new Map(groups.map((group) => [`job:${group.id}`, group]));
    const nodeRows = model.nodeRows.filter((row) => row.row >= visible.start && row.row < visible.end).map((row) => ({ ...row, row: row.row - visible.start }));
    const absoluteHighlight = highlightJobId == null ? undefined : model.jobRows.get(`job:${highlightJobId}`);
    const highlightedRow = absoluteHighlight != null && absoluteHighlight >= visible.start && absoluteHighlight < visible.end ? absoluteHighlight - visible.start : undefined;
    const planRows = visiblePlanRows(visibleModel.planRows, window);
    const allTaskKeys = new Set((fullDayResult ?? plotResult).tasks?.map((task) => `job:${task.id}`) ?? []);
    const executionRows = timelineExecutionRows(originalModel, window);
    const maxBucket = bucketRows.reduce((maximum, item) => Math.max(maximum, item.total), 0);
    const currentTime = dayjs(now);
    const current = currentTime.format('YYYY-MM-DD') === date ? currentTime.hour() * 3600 + currentTime.minute() * 60 + currentTime.second() : null;
    const density = timelineDensity(originalModel, visibleCollapsed, current ?? -1);
    const densityOpacities = timelineDensityOpacities(density);
    const gridLines = () => {
      const width = chart.getWidth();
      const top = 32 - visible.offset;
      const bottom = top + names.length * rowHeight;
      const divisions = hours === 24 ? 12 : 6;
      const horizontal = Array.from({ length: names.length + 1 }, (_, index) => ({
        id: `row-line-${index}`, type: 'line', silent: true,
        shape: { x1: 0, y1: top + index * rowHeight, x2: width, y2: top + index * rowHeight },
        style: { stroke: token.colorSplit, lineWidth: 1, opacity: 0.5 },
      }));
      const vertical = Array.from({ length: divisions }, (_, index) => ({
        id: `time-line-${index}`, type: 'line', silent: true,
        shape: { x1: 240 + (width - 240) * index / divisions, y1: top, x2: 240 + (width - 240) * index / divisions, y2: bottom },
        style: { stroke: token.colorSplit, lineWidth: 1, opacity: 0.5 },
      }));
      const highlight = highlightedRow == null ? [] : [{
        id: 'highlighted-job', type: 'rect', silent: true, z: 0,
        shape: { x: 0, y: top + highlightedRow * rowHeight, width, height: rowHeight },
        style: { fill: token.colorPrimaryBg, opacity: 0.55 },
      }];
      const empty = meta.flatMap((item, index) => !item.key.startsWith('job:') || executionRows.has(index) || !allTaskKeys.has(item.key) ? [] : [{
        id: `empty-job-${index}`, type: 'text', silent: true, x: 248, y: top + index * rowHeight + rowHeight / 2,
        style: { text: '当前范围无执行', fill: token.colorTextTertiary, fontSize: 11, textVerticalAlign: 'middle' },
      }]);
      return [...highlight, ...horizontal, ...vertical, ...empty];
    };
    const executionShape = (rect: any, api: any, anomalous: boolean) => {
      if (!rect) return null;
      const hitRect = echarts.graphic.clipRectByRect({ x: rect.x - Math.max(0, 12 - rect.width) / 2, y: rect.y, width: Math.max(12, rect.width), height: rect.height }, { x: 240, y: rect.y, width: chart.getWidth() - 240, height: rect.height });
      const children: any[] = [
        { type: 'rect', shape: hitRect, style: { fill: 'transparent' } },
        { type: 'rect', shape: rect, style: api.style() },
      ];
      if (anomalous) {
        const x = Math.max(240, Math.min(rect.x + rect.width - 7, chart.getWidth() - 7));
        children.push({ type: 'polygon', silent: true, shape: { points: [[x, rect.y], [x + 7, rect.y], [x + 3.5, rect.y + 7]] }, style: { fill: token.colorWarning, stroke: token.colorBgContainer, lineWidth: 1 } });
      }
      return { type: 'group', children };
    };
    chart.setOption({
      animation: false,
      grid: { left: 240, right: 0, top: 32 - visible.offset, bottom: 4, containLabel: false },
      legend: { show: false },
      graphic: gridLines(),
      tooltip: { trigger: 'item', renderMode: 'html', appendTo: 'body', backgroundColor: token.colorBgElevated, borderColor: token.colorBorder, textStyle: { color: token.colorText, fontSize: 12 }, formatter: (params: any) => {
        const content = (() => {
        if (params.seriesName === '流程节点') {
          const node = nodeRows[params.dataIndex]?.node;
          if (!node) return '';
          const duration = getNodeDurationMs(node);
          return `${node.nodeName || node.nodeId}\n状态：${executionStates[node.status] ?? '未知状态'}\n开始：${node.beginTime || '未记录'}\n结束：${node.endTime || '未记录'}\n耗时：${duration == null ? '未知' : `${duration} 毫秒`}${node.reason ? `\n原因：${node.reason}` : ''}${node.jobLogId ? '\n点击查看日志' : ''}`;
        }
        if (params.seriesName === '高频密度') {
          const item = density[params.dataIndex];
          if (!item) return '';
          return `${names[item.row]}\n时段：${timeLabel(item.begin)} – ${timeLabel(item.end)}\n${item.planned ? `计划：${item.total} 次` : `执行：${item.total} 次\n失败：${item.failed} 次${item.anomalies ? `\n异常耗时：${item.anomalies} 次` : ''}`}\n点击放大查看`;
        }
        if (params.seriesName === '计划执行') {
          const item = planRows[params.dataIndex];
          if (!item) return '';
          const plan = item.plan;
          return `${names[item.row]}${plan.paused ? '（已暂停）' : ''}\n${plan.end > plan.start ? `时段：${timeLabel(item.begin)} – ${timeLabel(item.end)}\n计划：${plan.count} 次` : `计划时间：${timeLabel(item.begin)}`}\nCron：${plan.cron || '未知'}\n预计耗时：${plan.durationMs == null ? '未知' : `${plan.durationMs} 毫秒`}`;
        }
        if (params.seriesName === '聚合执行') {
          const item = bucketRows[params.dataIndex];
          if (!item) return '';
          return `${names[item.row]}\n时段：${timeLabel(item.begin)} – ${timeLabel(item.end)}\n执行：${item.total} 次\n失败：${item.failed} 次${Number(item.bucket.durationAnomalies ?? 0) ? `\n异常耗时：${item.bucket.durationAnomalies} 次` : ''}\n点击放大到 1 小时查看明细（高频数据仍可能聚合）`;
        }
        const row = rows[params.dataIndex];
        if (params.seriesName !== '执行记录' || !row) return '';
        const e = row.entry;
        const duration = jobLogDurationPlaceholder(e.status) ?? (e.durationMs != null ? `${e.durationMs} 毫秒` : e.duration != null ? `${e.duration} 秒` : '未知');
        return `${e.jobName || (e.jobId == null ? `记录 #${e.id}` : `任务 #${e.jobId}`)}${e.crossDay ? '（跨天）' : ''}\n记录 ID：${e.id}\n开始：${e.beginTime.replace('T', ' ')}\n结束：${e.endTime?.replace('T', ' ') || '未知'}\n耗时：${duration}\n结果：${statusText[e.status] || '未知'}${e.durationAnomaly ? `\n异常耗时：超过此前 ${e.baselineSamples} 次成功平均 ${e.baselineDurationMs} 毫秒的 2 倍` : ''}${e.jobType === 1 && e.jobId != null ? '\n点击展开或收起节点' : ''}`;
        })();
        return timelineTooltipHtml(content);
      } },
      dataZoom: [{ type: 'inside', xAxisIndex: 0, startValue: activeZoom.current?.start ?? window.start, endValue: activeZoom.current?.end ?? window.end, minValueSpan: 600, filterMode: 'none', zoomOnMouseWheel: true, moveOnMouseMove: true, moveOnMouseWheel: false, preventDefaultMouseMove: true }],
      xAxis: { type: 'value', min: 0, max: 86400, interval: hours <= 1 ? (hours <= 0.5 ? 120 : 600) : hours <= 6 ? 3600 : 7200, position: 'top', axisTick: { show: false }, axisLine: { show: false }, axisLabel: { color: token.colorTextSecondary, align: 'center', formatter: (value: number) => value === window.end ? `{last|${timeLabel(value)}}` : timeLabel(value), rich: { last: { padding: [0, 32, 0, 0], color: token.colorTextSecondary } } }, splitLine: { show: false } },
      yAxis: { type: 'category', triggerEvent: true, data: names, inverse: true, tooltip: { show: true, extraCssText: 'max-width: 420px; white-space: normal; overflow-wrap: anywhere;', formatter: (item: any) => { const index = item.dataIndex ?? names.indexOf(item.value); return timelineTooltipHtml(timelineTaskTooltip(names[index] ?? item.value, meta[index], taskDetails.get(meta[index]?.key ?? ''))); } }, axisLine: { show: false }, axisTick: { show: false }, axisLabel: { color: token.colorText, width: 220, align: 'left', margin: 230, overflow: 'truncate', lineHeight: compact ? 16 : 19, formatter: (name: string, index: number) => { const entry = meta[index]; if (entry?.groupHeader) return `${closedGroups.has(entry.key.slice(6)) ? '▶' : '▼'} ${name}`; const clean = (text: string) => text.replace(/[{}|\n\r]/g, ' '); if (entry?.node) return `  ↳ ${clean(middleEllipsis(name))}\n{cron|    ${entry.nodeLabel}${entry.node.jobLogId ? ' · 查看日志' : ''}}`; const frequency = entry?.cron ? frequencyMap[entry.cron] : undefined; const label = frequency != null && frequency > 200 ? `${visibleCollapsed[index] ? '▶' : '▼'} ${clean(middleEllipsis(name))}` : clean(middleEllipsis(name)); const sub = frequency != null && frequency > 200 ? ` ${describeTimelineCron(entry?.cron ?? null)} · ${Math.round(frequency)}次/天` : clean(describeTimelineCron(entry?.cron ?? null)); return `{kind|${entry?.jobType === 1 ? '流' : entry?.jobType === 0 ? '任' : '—'}} ${label}${entry?.paused ? '（已暂停）' : ''}\n{cron|${sub}}`; }, rich: { kind: { color: token.colorPrimary, fontWeight: 'bold' }, cron: { color: token.colorTextSecondary, fontSize: 11 } } }, splitLine: { show: false } },
      series: [
        { name: '流程节点', type: 'custom', renderItem: (params: any, api: any) => {
          const row = api.value(0); const start = api.coord([api.value(1), row]); const end = api.coord([api.value(2), row]);
          const height = Math.min(20, api.size([0, 1])[1] * 0.6);
          const rect = echarts.graphic.clipRectByRect({ x: start[0], y: start[1] - height / 2, width: Math.max(2, end[0] - start[0]), height }, { x: params.coordSys.x, y: params.coordSys.y, width: params.coordSys.width, height: params.coordSys.height });
          return executionShape(rect, api, false);
        }, data: nodeRows.map(({ row, begin, end, node }) => ({ value: [row, begin, end], itemStyle: { color: node.status === 40 ? token.colorSuccess : node.status === 50 ? token.colorError : node.status === 20 || node.status === 30 ? token.colorPrimary : token.colorTextTertiary } })) },
        { name: '高频密度', type: 'custom', renderItem: (params: any, api: any) => {
          const row = api.value(0); const start = api.coord([api.value(1), row]); const end = api.coord([api.value(2), row]);
          const height = Math.min(20, api.size([0, 1])[1] * 0.6);
          const rect = echarts.graphic.clipRectByRect({ x: start[0], y: start[1] - height / 2, width: Math.max(1, end[0] - start[0]), height }, { x: params.coordSys.x, y: params.coordSys.y, width: params.coordSys.width, height: params.coordSys.height });
          return executionShape(rect, api, !!api.value(3));
        }, data: density.map((item, index) => ({ value: [item.row, item.begin, item.end, item.anomalies], itemStyle: { color: item.planned ? token.colorPrimary : item.failed ? token.colorError : item.other ? token.colorTextTertiary : token.colorSuccess, opacity: densityOpacities[index] } })) },
        { name: '执行记录', type: 'custom', renderItem: (params: any, api: any) => {
          const row = api.value(0); const start = api.coord([api.value(1), row]); const end = api.coord([api.value(2), row]);
          const height = visibleCollapsed[row] ? 6 : Math.min(20, api.size([0, 1])[1] * 0.6);
          const rect = echarts.graphic.clipRectByRect({ x: start[0], y: start[1] - height / 2, width: Math.max(2, end[0] - start[0]), height }, { x: params.coordSys.x, y: params.coordSys.y, width: params.coordSys.width, height: params.coordSys.height });
          return executionShape(rect, api, !!api.value(3));
        }, data: rows.map((row) => ({ value: [row.row, row.begin, row.end, row.entry.durationAnomaly ? 1 : 0], itemStyle: { color: row.entry.status === 2 ? token.colorSuccess : row.entry.status === 9 ? token.colorError : token.colorTextTertiary, opacity: row.running && !reducedMotion && currentTime.second() % 2 ? 0.45 : 1 } })) },
        { name: '聚合执行', type: 'custom', renderItem: (params: any, api: any) => {
          const row = api.value(0); const start = api.coord([api.value(1), row]); const end = api.coord([api.value(2), row]);
          const height = visibleCollapsed[row] ? 6 : Math.min(20, api.size([0, 1])[1] * 0.6);
          const rect = echarts.graphic.clipRectByRect({ x: start[0], y: start[1] - height / 2, width: Math.max(2, end[0] - start[0] - 1), height }, { x: params.coordSys.x, y: params.coordSys.y, width: params.coordSys.width, height: params.coordSys.height });
          return executionShape(rect, api, !!api.value(3));
        }, data: bucketRows.map((item) => ({ value: [item.row, item.begin, item.end, Number(item.bucket.durationAnomalies ?? 0)], itemStyle: { color: item.failed > 0 ? token.colorError : token.colorSuccess, opacity: bucketOpacity(item.total, maxBucket) } })) },
        { name: '计划执行', type: 'custom', renderItem: (params: any, api: any) => {
          const row = api.value(0); const start = api.coord([api.value(1), row]); const end = api.coord([api.value(2), row]);
          const height = visibleCollapsed[row] ? 6 : Math.min(20, api.size([0, 1])[1] * 0.6);
          const rect = echarts.graphic.clipRectByRect({ x: start[0], y: start[1] - height / 2, width: Math.max(4, end[0] - start[0] - (api.value(3) ? 1 : 0)), height }, { x: params.coordSys.x, y: params.coordSys.y, width: params.coordSys.width, height: params.coordSys.height });
          const style = planBlockStyle(end[0] - start[0], !!api.value(3));
          return rect ? { type: 'rect', shape: rect, style: api.style(style === 'solid'
            ? { fill: token.colorPrimary, stroke: 'none', opacity: 0.55 }
            : { fill: 'transparent', stroke: token.colorPrimary, lineWidth: 1, lineDash: style === 'dashed' ? [4, 3] : undefined }) } : null;
        }, data: planRows.map((item) => ({ value: [item.row, item.begin, item.end, item.plan.end > item.plan.start ? 1 : 0], itemStyle: { opacity: item.plan.paused ? 0.5 : 1 } })) },
        ...[['成功', token.colorSuccess], ['失败', token.colorError], ['其他', token.colorTextTertiary]].map(([name, color]) => ({ name, type: 'scatter', data: [], itemStyle: { color } })),
        ...(current === null ? [] : [{ name: '当前时刻', type: 'scatter', data: [], itemStyle: { color: token.colorError }, markLine: { symbol: 'none', silent: true, label: { show: false }, lineStyle: { color: token.colorError, type: 'solid' }, data: [{ xAxis: current }] } }]),
      ],
    }, { notMerge: true });
    chart.off('datazoom');
    chart.on('datazoom', () => {
      const zoom = (chart.getOption().dataZoom as any[])[0];
      const { start, end } = timelineZoomWindow(Number(zoom.start), Number(zoom.end));
      activeZoom.current = { start, end };
      if (zoomTimer.current) clearTimeout(zoomTimer.current);
      zoomTimer.current = setTimeout(() => { activeZoom.current = null; zoomTimer.current = null; onWindowChangeRef.current((end - start) / 3600, start); }, 250);
    });
    const zr = chart.getZr();
    const down = (event: any) => { pointer.current = { x: event.offsetX, y: event.offsetY }; moved.current = false; };
    const move = (event: any) => { if (pointer.current && Math.hypot(event.offsetX - pointer.current.x, event.offsetY - pointer.current.y) > 4) moved.current = true; };
    const up = () => { pointer.current = null; };
    const doubleClick = () => { chart.dispatchAction({ type: 'dataZoom', start: 0, end: 100 }); };
    zr.on('mousedown', down); zr.on('mousemove', move); zr.on('mouseup', up); zr.on('dblclick', doubleClick);
    const wheel = (event: WheelEvent) => {
      if (!event.shiftKey && Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault(); event.stopImmediatePropagation();
      const zoom = (chart.getOption().dataZoom as any[])[0];
      const range = timelinePan(Number(zoom.start), Number(zoom.end), event.deltaX || event.deltaY, chart.getWidth() - 240);
      chart.dispatchAction({ type: 'dataZoom', ...range });
    };
    element.current.addEventListener('wheel', wheel, { passive: false, capture: true });
    chart.off('click');
    chart.off('mouseover');
    chart.off('mouseout');
    chart.on('mouseover', (params) => {
      hovered.current = (params.componentType === 'yAxis' && params.targetType === 'axisLabel') || (params.seriesIndex != null && params.seriesIndex < 4);
    });
    chart.on('mouseout', () => {
      if (hovered.current) { hovered.current = false; queueMicrotask(() => updateClock.current()); }
    });
    chart.on('click', (params) => {
      if (loading || dragging !== null || moved.current) return;
      if (params.componentType === 'yAxis' && params.targetType === 'axisLabel' && params.event) {
        const index = Math.floor((params.event.offsetY - 32 + visible.offset) / rowHeight);
        const item = meta[index];
        if (item?.node) { if (item.node.jobLogId) setDetailId(item.node.jobLogId); return; }
        if (item?.groupHeader) {
          const group = item.key.slice(6);
          setClosedGroups((old) => { const next = new Set(old); if (next.has(group)) next.delete(group); else next.add(group); return next; });
          return;
        }
        if (item?.cron && (frequencyMap[item.cron] ?? 0) > 200 && collapseHigh && hours >= 1)
          setExpanded((old) => { const next = new Set(old); if (next.has(item.key)) next.delete(item.key); else next.add(item.key); return next; });
        return;
      }
      if (params.seriesName === '高频密度') { const item = density[params.dataIndex]; if (item) onWindowChangeRef.current(1, Math.max(0, item.begin - 1800)); return; }
      if (params.seriesName === '流程节点') { const id = nodeRows[params.dataIndex]?.node.jobLogId; if (id) setDetailId(id); return; }
      const target = timelineClickTarget(params.seriesName ?? '', params.dataIndex, visibleModel);
      if (target?.type === 'detail') { if (target.entry.jobType === 1 && target.entry.jobId != null) setFlow((old) => old?.id === target.entry.id ? null : target.entry); else setDetail(target.entry); }
      if (target?.type === 'zoom') onWindowChangeRef.current(1, target.start);
    });
    const observer = new ResizeObserver(() => {
      chart.resize();
      chart.setOption({ graphic: gridLines() });
    });
    observer.observe(element.current);
    return () => { observer.disconnect(); zr.off('mousedown', down); zr.off('mousemove', move); zr.off('mouseup', up); zr.off('dblclick', doubleClick); element.current?.removeEventListener('wheel', wheel, true); };
  }, [date, model, groups, token, window.start, window.end, hours, loading, dragging, now, reducedMotion, highlightJobId, visible.start, visible.end, visible.offset, compact, collapseHigh, expanded, rowHeight, frequencies, result.frequencies, fullDayResult?.frequencies, closedGroups]);
  const isToday = dayjs(now).format('YYYY-MM-DD') === date;
  const runningActivity = baseModel.rows.filter((row) => row.running).map((row) => ({
    key: row.entry.jobId == null ? `log:${row.entry.id}` : `job:${row.entry.jobId}`,
    name: row.entry.jobName || `任务 #${row.entry.jobId ?? row.entry.id}`,
    minutes: Array.from({ length: Math.max(0, Math.floor(row.end / 60) - Math.floor(row.begin / 60) + 1) }, (_, i) => Math.floor(row.begin / 60) + i).filter((minute) => minute < 1440),
  }));
  return (
    <div className="job-timeline-content">
      <div className="job-timeline-header" style={{ borderColor: token.colorSplit }}>
        <div className="job-timeline-summary">
          <div className="job-timeline-date">{dayjs(selectedDate).format('YYYY年M月D日')} 星期{['日', '一', '二', '三', '四', '五', '六'][dayjs(selectedDate).day()]} {loading && <Spin size="small" aria-label="时间轴加载中" />}</div>
          <div style={{ color: token.colorTextSecondary }}>{dayjs(selectedDate).isAfter(dayjs(), 'day')
            ? planVisible ? `计划 ${planStats?.total ?? '—'} 次，涉及 ${planStats?.tasks ?? '—'} 个任务（尚未执行）` : '计划已隐藏'
            : `当日共 ${result.stats ? Number(result.stats.total ?? 0) : result.entries.length} 次执行，涉及 ${executionCount} 个任务`}</div>
        </div>
        <div className="job-timeline-controls">
          <Select aria-label="任务排序" value={sort} onChange={setSort} options={[{ value: 'id', label: '默认顺序' }, { value: 'name', label: '任务名称' }, { value: 'next', label: '下次触发（预计）' }, { value: 'frequency', label: '执行频率' }]} style={{ width: 110 }} />
          <Switch aria-label="按任务分组" checked={groupEnabled} disabled={groupError} onChange={setGroupEnabled} checkedChildren="按任务分组" unCheckedChildren="按任务分组" />
          <Switch aria-label="紧凑模式" checked={compact} onChange={setCompact} checkedChildren="紧凑模式" unCheckedChildren="紧凑模式" />
          <Switch aria-label="折叠高频任务" checked={collapseHigh} onChange={setCollapseHigh} checkedChildren="折叠高频任务" unCheckedChildren="折叠高频任务" />
          <span style={{ color: token.colorTextSecondary }}>时间范围</span>
          <Segmented aria-label="时间范围" value={hours} options={[{ label: '全天', value: 24 }, { label: '6 小时', value: 6 }, { label: '1 小时', value: 1 }]}
            onChange={(value) => { if (zoomTimer.current) clearTimeout(zoomTimer.current); activeZoom.current = null; const nextHours = Number(value); const nextOffset = timelineRangeOffset(nextHours, dragging ?? offset); setDragging(null); onWindowChange(nextHours, nextOffset); }} />
          {hours !== 24 && <><Slider aria-label="时间窗口起点" min={0} max={86400 - Math.round(hours * 3600)} step={60} value={shown} onChange={setDragging} onChangeComplete={(value) => { if (zoomTimer.current) clearTimeout(zoomTimer.current); activeZoom.current = null; setDragging(null); onWindowChange(hours, value); }} tooltip={{ formatter: (value) => timeLabel(value ?? 0) }} style={{ width: 120, marginInline: 4 }} />
            <span style={{ color: token.colorTextSecondary }}>{timeLabel(shown)} – {timeLabel(shown + hours * 3600)}</span></>}
        </div>
      </div>
      <JobActivityBar executions={[...(plotResult.activity ?? []), ...runningActivity]} plans={planActivity} window={window} current={isToday ? dayjs(now).hour() * 3600 + dayjs(now).minute() * 60 + dayjs(now).second() : undefined} />
      <div className="job-timeline-plot-wrap">
      {flow && <div className="job-timeline-flow-info" style={{ background: token.colorBgContainer }}>
        <span className="job-timeline-flow-summary" title={`流程执行 #${flow.id}${flowRun ? ` · ${flowRun.nodes.length} 个节点` : flowError ? ' · 节点加载失败' : ' · 加载中'}`}>
          #{flow.id} · {flowError ? '加载失败' : flowRun ? flowRun.nodes.length ? `${flowRun.nodes.length} 个节点` : '暂无节点' : '加载中'}
        </span>
        {flowError && <Button size="small" type="link" onClick={() => setFlowRetry((value) => value + 1)}>重试</Button>}
        <Button size="small" type="link" onClick={() => setDetail(flow)}>流程日志</Button><Button size="small" type="link" onClick={() => setFlow(null)}>收起</Button>
      </div>}
      <div ref={plotElement} className="job-timeline-plot" onScroll={(event) => { if (names.length > 300) setScrollTop(event.currentTarget.scrollTop); }}>
        <div style={{ height: Math.max(rowHeight + 36, names.length * rowHeight + 36) }}>
          <div ref={element} role="img" aria-label={`${date} 任务执行时间轴`} style={{ width: '100%', height: Math.max(rowHeight + 36 - visible.offset, (visible.end - visible.start) * rowHeight + 36 - visible.offset), ...(visible.virtual ? { position: 'sticky', top: 0 } : {}) }} />
        </div>
        {!loading && !emptyPending && names.length === 0 && <div className="job-timeline-empty"><Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="当前没有可显示的任务" /></div>}
      </div>
      </div>
      <div className="job-timeline-legend" style={{ color: token.colorTextSecondary, borderColor: token.colorSplit }}>
        {[[token.colorSuccess, '成功'], [token.colorError, '失败'], [token.colorTextTertiary, '其他']].map(([color, label]) => (
          <span key={label}><i style={{ background: color }} />{label}</span>
        ))}
        <span><span style={{ color: token.colorWarning }}>▼</span> 异常耗时</span>
        {isToday && <span><i className="job-timeline-current" style={{ background: token.colorError }} />当前时刻</span>}
        {plans.length > 0 && <span><i style={{ border: `1px dashed ${token.colorPrimary}` }} />计划</span>}
      </div>
      {detail && <JobTimelineDetail key={detail.id} id={detail.id} cron={detail.cron} onClose={() => setDetail(null)} />}
      {detailId != null && <JobTimelineDetail key={detailId} id={detailId} cron={null} onClose={() => setDetailId(null)} />}
    </div>
  );
}
