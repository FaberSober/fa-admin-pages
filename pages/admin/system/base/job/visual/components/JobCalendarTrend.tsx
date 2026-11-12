import * as echarts from 'echarts';
import dayjs from 'dayjs';
import { Button, theme, Typography } from 'antd';
import { useEffect, useMemo, useRef, useState } from 'react';
import { jobApi } from '@features/fa-admin-pages/services';
import { calendarTrend, type CalendarDay } from '../calendar';

export default function JobCalendarTrend({ month, days, refreshKey, onSelect }: { month: string; days: Record<string, CalendarDay>; refreshKey: number; onSelect: (date: string) => void }) {
  const element = useRef<HTMLDivElement>(null);
  const { token } = theme.useToken();
  const [planned, setPlanned] = useState<{ month: string; counts: Record<string, number> }>();
  const [planError, setPlanError] = useState(false);
  const [retry, setRetry] = useState(0);
  const today = dayjs().format('YYYY-MM-DD');
  const points = useMemo(() => calendarTrend(month, dayjs(`${month}-01`).daysInMonth(), days, today), [month, days, today]);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    const controller = new AbortController();
    setPlanError(false);
    setPlanned(undefined);
    jobApi.visualMonthlyPlanCounts(month, controller.signal).then((response) => {
      if (response.status !== 200) throw new Error(response.message);
      if (!controller.signal.aborted) setPlanned({ month, counts: Object.fromEntries(response.data.map((item) => [item.date, Number(item.total)])) });
    }).catch(() => { if (!controller.signal.aborted) setPlanError(true); });
    return () => controller.abort();
  }, [month, retry, refreshKey]);

  useEffect(() => {
    if (!element.current) return;
    const chart = echarts.init(element.current);
    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(element.current);
    chart.on('click', (event) => { const point = points[event.dataIndex]; if (point) onSelectRef.current(point.date); });
    const planValues = points.map((point) => planned?.month === month ? planned.counts[point.date] ?? null : null);
    const planCount = planValues.filter((value) => value != null).length;
    chart.setOption({
      animation: false,
      color: [token.colorSuccess, token.colorError, token.colorPrimary],
      grid: { left: 4, right: 4, top: 16, bottom: 8 },
      tooltip: { trigger: 'axis', renderMode: 'html', appendTo: 'body', backgroundColor: token.colorBgElevated, borderColor: token.colorBorder, textStyle: { color: token.colorText, fontSize: 12 }, axisPointer: { type: 'line', lineStyle: { color: token.colorTextTertiary, type: 'dashed' } }, formatter: (params: any) => {
        const point = points[params[0]?.dataIndex];
        if (!point) return '';
        const count = planned?.month === month ? planned.counts[point.date] : undefined;
        const row = (color: string, label: string, value: string) => `<div style="display:flex;align-items:center;gap:7px"><span style="width:3px;height:12px;border-radius:2px;background:${color}"></span><span>${label}：${value}</span></div>`;
        return `${point.date}${row(token.colorSuccess, '成功', point.success == null ? '—' : `${point.success} 次`)}${row(token.colorError, '失败', point.failed == null ? '—' : `${point.failed} 次`)}${row(token.colorWarning, '成功率', point.rate == null ? '—' : `${point.rate}%`)}${count == null ? '' : row(token.colorPrimary, point.date === today ? '今日剩余计划' : '计划', `${count} 次`)}`;
      } },
      xAxis: { type: 'category', boundaryGap: false, data: points.map((point) => point.date), axisTick: { show: false }, axisLine: { show: false }, axisLabel: { show: false } },
      yAxis: [
        { type: 'value', min: 0, minInterval: 1, splitNumber: 3, axisLabel: { show: false }, axisLine: { show: false }, axisTick: { show: false }, splitLine: { lineStyle: { color: token.colorSplit, type: 'dashed', opacity: 0.5 } } },
        { type: 'value', min: 0, max: 100, axisLabel: { show: false }, axisLine: { show: false }, axisTick: { show: false }, splitLine: { show: false } },
      ],
      series: [
        { name: '成功', type: 'line', stack: '执行', data: points.map((point, index) => point.success ?? (planValues[index] != null ? 0 : null)), showSymbol: false, lineStyle: { width: 2 }, areaStyle: { opacity: 0.22 } },
        { name: '失败', type: 'line', stack: '执行', data: points.map((point, index) => point.failed ?? (planValues[index] != null ? 0 : null)), showSymbol: false, lineStyle: { width: 1.5 }, areaStyle: { opacity: 0.28 } },
        { name: '计划次数', type: 'line', stack: '执行', data: planValues, showSymbol: planCount === 1, symbolSize: 5, lineStyle: { width: 2, type: 'dashed' }, areaStyle: { opacity: 0.15 }, connectNulls: false },
        { name: '成功率', type: 'line', yAxisIndex: 1, data: points.map((point) => point.rate), showSymbol: true, symbolSize: 5, itemStyle: { color: token.colorWarning }, lineStyle: { color: token.colorWarning, width: 1.5 }, connectNulls: false },
      ],
    });
    return () => { observer.disconnect(); chart.dispose(); };
  }, [points, token, planned, month, today]);

  return <>
    {planError && <Typography.Text type="danger" style={{ fontSize: 11 }}>计划数据加载失败 <Button type="link" size="small" onClick={() => setRetry((value) => value + 1)}>重试</Button></Typography.Text>}
    <div ref={element} role="img" aria-label={`${month} 每日成功、失败及计划次数的叠加趋势，横轴为日期`} style={{ width: '100%', height: 220 }} />
  </>;
}
