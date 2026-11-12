import { Tooltip, theme } from 'antd';
import { timelineActivityBins, type JobActivity } from '../timeline';

const time = (value: number) => `${String(Math.floor(value / 3600)).padStart(2, '0')}:${String(Math.floor(value % 3600 / 60)).padStart(2, '0')}`;

export default function JobActivityBar({ executions, plans, window, current }: { executions: JobActivity[]; plans: JobActivity[]; window: { start: number; end: number }; current?: number }) {
  const { token } = theme.useToken();
  const bins = timelineActivityBins(executions, plans, window);
  const max = Math.max(1, ...bins.map((bin) => bin.count));
  const width = Math.max(1, window.end - window.start);
  const marker = { flexShrink: 0, width: 9, height: 9, borderRadius: '50%', boxSizing: 'border-box' } as const;
  return (
    <div style={{ display: 'flex', alignItems: 'center', borderBottom: `1px solid ${token.colorSplit}` }}>
      <div style={{ width: 240, flexShrink: 0, padding: '4px 12px' }}>
        <div>时段活跃任务数</div><div style={{ color: token.colorTextSecondary, fontSize: 11 }}>执行或计划的不同任务</div>
      </div>
      <svg aria-label="时段活跃任务数" role="img" viewBox={`0 0 ${width} 32`} preserveAspectRatio="none" style={{ flex: 1, width: 0, height: 32, overflow: 'hidden' }}>
        {bins.map((bin) => {
          const height = Math.max(3, bin.count / max * 28);
          const x = bin.start - window.start;
          const barWidth = Math.max(1, bin.end - bin.start - width / 900);
          return <Tooltip key={bin.start} color={token.colorBgElevated} overlayInnerStyle={{ color: token.colorText, fontSize: 12, border: `1px solid ${token.colorBorder}`, padding: '10px 12px' }} overlayStyle={{ maxWidth: 380 }} title={<div>
            <div style={{ fontWeight: 600, marginBottom: 4 }}>{time(bin.start)}–{time(bin.end)}</div>
            <div>活跃任务 {bin.count} 个（执行 {bin.executed.length} · 计划 {bin.tasks.length - bin.executed.length}）</div>
            <div style={{ maxHeight: 220, overflowY: 'auto', margin: '6px 0' }}>
              {bin.tasks.map((task) => <div key={task.key} style={{ display: 'flex', alignItems: 'center', gap: 7, marginTop: 3, fontSize: 'inherit' }}>
                <span aria-hidden style={{ ...marker, border: `1px solid ${token.colorText}`, background: task.executed ? token.colorText : 'transparent' }} />
                <span>{task.name}</span>
              </div>)}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: token.colorTextSecondary, fontSize: 'inherit' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}><i aria-hidden style={{ ...marker, background: token.colorTextSecondary }} />已执行/运行中</span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}><i aria-hidden style={{ ...marker, border: `1px solid ${token.colorTextSecondary}` }} />计划</span>
            </div>
          </div>}>
            <g tabIndex={0} aria-label={`${time(bin.start)}–${time(bin.end)}，活跃任务 ${bin.count} 个`}>
              <rect x={x} y={0} width={bin.end - bin.start} height={32} fill="transparent" />
              <rect x={x} y={32 - height} width={barWidth} height={height} fill={bin.count >= 4 ? token.colorWarning : token.colorPrimary} />
            </g>
          </Tooltip>;
        })}
        {current != null && current >= window.start && current <= window.end && <line x1={current - window.start} x2={current - window.start} y1={0} y2={32} stroke={token.colorError} strokeWidth={width / 900} pointerEvents="none" />}
      </svg>
    </div>
  );
}
