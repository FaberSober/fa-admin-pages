import * as echarts from '@features/fa-admin-pages/components/echarts/runtime';
import dayjs from 'dayjs';
import { LeftOutlined, RightOutlined } from '@ant-design/icons';
import { DragModal } from '@fa/ui';
import { Button, DatePicker, Flex, Spin, theme, Typography } from 'antd';
import { useEffect, useMemo, useRef, useState } from 'react';
import { jobApi } from '@features/fa-admin-pages/services';
import { calendarPlanHeight, calendarTrend, type CalendarDay } from '../calendar';

type Point = ReturnType<typeof calendarTrend>[number];

function TrendChart({ month, points, plans, today, full, onSelect }: { month: string; points: Point[]; plans?: Record<string, number>; today: string; full?: boolean; onSelect: (date: string) => void }) {
  const element = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const { token } = theme.useToken();

  useEffect(() => {
    if (!element.current) return;
    const chart = echarts.init(element.current);
    const observer = new ResizeObserver(() => chart.resize());
    observer.observe(element.current);
    chart.getZr().on('click', (event) => {
      const pixel = [event.offsetX, event.offsetY];
      if (!chart.containPixel({ gridIndex: 0 }, pixel)) return;
      const index = chart.convertFromPixel({ xAxisIndex: 0 }, pixel[0]);
      if (points[index]) onSelectRef.current(points[index].date);
    });
    const planValues = points.map((point) => calendarPlanHeight(point.date, today, point.total, plans?.[point.date]));
    // shortcut: 按图高估算微小色段，图表支持动态缩放时改用实际坐标轴范围。
    const roundingThreshold = Math.max(0, ...points.map((point) => point.total ?? 0), ...planValues.map((value) => value ?? 0)) * 2.5 / (chart.getHeight() - (full ? 110 : 37));
    chart.setOption({
      animation: false,
      color: [token.colorError, token.colorSuccess, token.colorTextTertiary, token.colorPrimary, token.colorWarning],
      grid: full ? { left: 55, right: 55, top: 65, bottom: 45 } : { left: 4, right: 8, top: 12, bottom: 25 },
      legend: { show: !!full, top: 0, bottom: 'auto', itemWidth: 14, itemHeight: 8, itemGap: 20, data: ['失败', '成功', '其他', '计划', '成功率'], textStyle: { color: token.colorTextSecondary } },
      tooltip: { trigger: 'axis', renderMode: 'html', appendTo: 'body', backgroundColor: token.colorBgElevated, borderColor: token.colorBorder, textStyle: { color: token.colorText, fontSize: 12 }, axisPointer: { type: 'line', lineStyle: { color: token.colorTextTertiary, type: 'dashed' } }, formatter: (params: any) => {
        const index = params[0]?.dataIndex;
        const point = points[index];
        if (!point) return '';
        const count = plans?.[point.date];
        const row = (color: string, label: string, value: string) => `<div style="display:flex;align-items:center;gap:7px"><span style="width:3px;height:12px;border-radius:2px;background:${color}"></span><span>${label}：${value}</span></div>`;
        const value = (n: number | null) => n == null ? '—' : `${n} 次`;
        return `${point.date}${row(token.colorText, '总执行', value(point.total))}${row(token.colorError, '失败', value(point.failed))}${row(token.colorSuccess, '成功', value(point.success))}${row(token.colorTextTertiary, '其他', value(point.other))}${row(token.colorWarning, '成功率', point.rate == null ? '—' : `${point.rate}%`)}${count == null || point.date < today ? '' : row(token.colorPrimary, point.date === today ? '今日剩余计划' : '预计计划', `${count} 次`)}${point.date === today && planValues[index] != null ? row(token.colorPrimary, '预计全天总量', `${planValues[index]} 次`) : ''}`;
      } },
      xAxis: { type: 'category', data: points.map((point) => point.date), axisTick: { show: false }, axisLabel: { color: token.colorTextSecondary, interval: (index: number) => index === points.length - 1 || (index % (full ? 2 : 6) === 0 && points.length - 1 - index >= (full ? 2 : 4)), formatter: (value: string) => String(Number(value.slice(-2))) }, axisLine: { lineStyle: { color: token.colorSplit } } },
      yAxis: [
        { type: 'value', name: full ? '执行次数' : '', min: 0, minInterval: 1, splitNumber: 3, axisLabel: { show: !!full, color: token.colorTextSecondary }, nameTextStyle: { color: token.colorTextSecondary }, splitLine: { lineStyle: { color: token.colorSplit, type: 'dashed', opacity: 0.5 } } },
        { type: 'value', name: full ? '成功率' : '', min: 0, max: 100, axisLabel: { show: !!full, color: token.colorTextSecondary, formatter: '{value}%' }, nameTextStyle: { color: token.colorTextSecondary }, splitLine: { show: false } },
      ],
      series: [
        { name: '计划', type: 'bar', data: planValues, barWidth: full ? '45%' : undefined, barGap: '-100%', z: 1, itemStyle: full ? { color: echarts.color.modifyAlpha(token.colorPrimary, 0.12), borderColor: token.colorPrimary, borderWidth: 1, borderType: 'dashed', borderRadius: [2, 2, 0, 0] } : { color: token.colorPrimary, opacity: 0.35, borderRadius: [2, 2, 0, 0] } },
        { name: '失败', type: 'bar', stack: '执行', barWidth: full ? '45%' : undefined, data: points.map((point) => ({ value: point.failed === 0 ? null : point.failed, itemStyle: { borderRadius: (point.success ?? 0) + (point.other ?? 0) <= roundingThreshold ? [2, 2, 0, 0] : 0 } })) },
        { name: '成功', type: 'bar', stack: '执行', data: points.map((point) => ({ value: point.success === 0 ? null : point.success, itemStyle: { borderRadius: (point.other ?? 0) <= roundingThreshold ? [2, 2, 0, 0] : 0 } })) },
        { name: '其他', type: 'bar', stack: '执行', itemStyle: { borderRadius: [2, 2, 0, 0] }, data: points.map((point) => point.other === 0 ? null : point.other) },
        ...(full ? [{ name: '成功率', type: 'line', yAxisIndex: 1, data: points.map((point) => point.rate), showSymbol: false, itemStyle: { color: token.colorWarning }, lineStyle: { color: token.colorWarning, width: 2 }, connectNulls: false }] : []),
      ],
    });
    return () => { observer.disconnect(); chart.dispose(); };
  }, [points, token, plans, today, full]);

  return <div ref={element} role="img" aria-label={`${month} 每日执行和计划次数${full ? '及成功率' : ''}趋势，点击选择日期`} style={{ width: '100%', height: full ? 420 : 220 }} />;
}

export default function JobCalendarTrend({ month, days, refreshKey, open, loading, error, onClose, onSelect }: { month: string; days: Record<string, CalendarDay>; refreshKey: number; open: boolean; loading: boolean; error: boolean; onClose: () => void; onSelect: (date: string) => void }) {
  const [planned, setPlanned] = useState<{ month: string; counts: Record<string, number> }>();
  const [planError, setPlanError] = useState(false);
  const [retry, setRetry] = useState(0);
  const today = dayjs().format('YYYY-MM-DD');
  const points = useMemo(() => calendarTrend(month, dayjs(`${month}-01`).daysInMonth(), days, today), [month, days, today]);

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

  const props = { month, points, plans: planned?.month === month ? planned.counts : undefined, today, onSelect };
  return <>
    {!loading && !error && <>
      {planError && <Typography.Text type="danger" style={{ fontSize: 11 }}>计划数据加载失败 <Button type="link" size="small" onClick={() => setRetry((value) => value + 1)}>重试</Button></Typography.Text>}
      <TrendChart {...props} />
    </>}
    <DragModal title={`${month} 月度执行趋势`} open={open} onCancel={onClose} footer={null} width={1000}>
      <Flex align="center" gap={8}>
        <Button aria-label="趋势上个月" icon={<LeftOutlined />} onClick={() => onSelect(dayjs(`${month}-01`).subtract(1, 'month').format('YYYY-MM-DD'))} />
        <DatePicker picker="month" aria-label="选择趋势月份" value={dayjs(`${month}-01`)} allowClear={false} onChange={(value) => { if (value) onSelect(value.startOf('month').format('YYYY-MM-DD')); }} />
        <Button aria-label="趋势下个月" icon={<RightOutlined />} onClick={() => onSelect(dayjs(`${month}-01`).add(1, 'month').format('YYYY-MM-DD'))} />
      </Flex>
      {planError && <Typography.Text type="danger" style={{ marginLeft: 12, fontSize: 11 }}>计划数据加载失败 <Button type="link" size="small" onClick={() => setRetry((value) => value + 1)}>重试</Button></Typography.Text>}
      {open && (loading ? <div className="job-visual-trend-placeholder"><Spin size="small" /></div> : error ? <div className="job-visual-trend-placeholder">月度数据加载失败</div> : <TrendChart {...props} full />)}
    </DragModal>
  </>;
}
