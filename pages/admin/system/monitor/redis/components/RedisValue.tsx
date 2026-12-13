import { CopyOutlined, FilterOutlined } from '@ant-design/icons';
import { FaJsonView, FaUtils } from '@fa/ui';
import { Button, Empty, Input, Segmented, Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { type ReactNode, useMemo, useState } from 'react';
import type { Admin } from '@/types';

type ValueMode = 'base64' | 'json' | 'raw';
const modeOptions = [
  { label: 'Base64 解码', value: 'base64' },
  { label: 'JSON 格式化', value: 'json' },
  { label: '原始文本', value: 'raw' },
] satisfies { label: string; value: ValueMode }[];

function decodeBase64(value: string): string | undefined {
  if (!value || !/^[A-Za-z0-9+/]+={0,2}$/.test(value)) return;
  try {
    const binary = atob(value);
    if (btoa(binary).replace(/=+$/, '') !== value.replace(/=+$/, '')) return;
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    if (bytes.some((byte) => byte === 127 || (byte < 32 && byte !== 9 && byte !== 10 && byte !== 13))) return;
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return undefined;
  }
}

function ValueModeControl({ mode, onChange }: { mode: ValueMode; onChange: (mode: ValueMode) => void }) {
  return <Segmented size="small" aria-label="值显示方式" value={mode} options={modeOptions} onChange={onChange} />;
}

function RedisValuePreview({ value, mode, extra }: { value: string; mode: ValueMode; extra?: ReactNode }) {
  const decoded = mode === 'base64' ? decodeBase64(value) : undefined;
  const text = decoded ?? value;
  const plainPreview = <pre className="redis-monitor-pre">{text || '（空字符串）'}</pre>;
  return (
    <section className="redis-monitor-value" aria-label="值详情预览">
      <header className="redis-monitor-detail-toolbar">
          <strong>值详情预览</strong>
          {extra}
          {mode === 'base64' && (decoded === undefined
            ? <Tag color="gold">无法解码为 UTF-8</Tag>
            : <Tag color="green">Base64 已解码 · UTF-8</Tag>)}
          <Button className="redis-monitor-copy-content" size="small" icon={<CopyOutlined />} disabled={!text} onClick={() => FaUtils.copyToClipboard(mode === 'raw' ? text : FaUtils.tryFormatJson(text), '内容')}>复制内容</Button>
      </header>
      {mode !== 'raw' && text.trim() ? (
        <FaJsonView
          data={text}
          className="redis-monitor-json"
          showToolbar={false}
          errorRender={() => plainPreview}
        />
      ) : plainPreview}
    </section>
  );
}

export function RedisStringValue({ value }: { value: string }) {
  const [mode, setMode] = useState<ValueMode>('json');
  return <RedisValuePreview value={value} mode={mode} extra={<ValueModeControl mode={mode} onChange={setMode} />} />;
}

export function RedisEntries({ detail }: { detail: Admin.RedisKeyDetail }) {
  const [filter, setFilter] = useState('');
  const [selectedIndex, setSelectedIndex] = useState<number>();
  const [page, setPage] = useState(1);
  const [mode, setMode] = useState<ValueMode>('json');
  const keyword = filter.trim().toLowerCase();
  const entries = useMemo(() => (detail.entries ?? []).map((entry, rowId) => ({
    ...entry,
    rowId,
    preview: (mode === 'base64' ? decodeBase64(entry.value) : undefined) ?? entry.value,
  })), [detail.entries, mode]);
  const rows = entries.filter((entry) =>
    [entry.field, entry.value, entry.preview]
      .some((text) => text?.toLowerCase().includes(keyword)),
  );
  const pageSize = 20;
  const currentPage = Math.min(page, Math.max(1, Math.ceil(rows.length / pageSize)));
  const pageRows = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const selected = pageRows.find((entry) => entry.rowId === selectedIndex) ?? pageRows[0];
  type Row = (typeof rows)[number];
  const columns: ColumnsType<Row> = [
    { title: '序号', width: 64, render: (_, row) => row.index ?? row.rowId + 1 },
    ...(detail.type === 'hash' ? [{ title: '字段 (Field)', dataIndex: 'field', width: '30%', ellipsis: true, className: 'redis-monitor-cell' }] : []),
    {
      title: '内容摘要 (Value)',
      dataIndex: 'preview',
      ellipsis: true,
      className: 'redis-monitor-cell',
      render: (value: string) => value || '（空字符串）',
    },
    ...(detail.type === 'zset' ? [{ title: 'Score', dataIndex: 'score', width: 96 }] : []),
    {
      title: '操作',
      width: 64,
      align: 'right',
      render: (_, row) => (
        <Button
          type="text"
          size="small"
          icon={<CopyOutlined />}
          aria-label="复制原始值"
          title="复制原始值"
          onClick={() => FaUtils.copyToClipboard(row.value, '原始值')}
        />
      ),
    },
  ];

  return (
    <>
      <section className="redis-monitor-detail-table" aria-label="数据项">
        <header className="redis-monitor-detail-toolbar">
            <strong>数据项</strong>
            <Tag>{keyword ? `${rows.length} / ${detail.size}` : detail.size}</Tag>
            <Input
              className="redis-monitor-entry-filter"
              size="small"
              allowClear
              prefix={<FilterOutlined />}
              aria-label="筛选字段或内容"
              placeholder="筛选字段或内容"
              value={filter}
              onChange={(event) => { setFilter(event.target.value); setPage(1); setSelectedIndex(undefined); }}
            />
            <ValueModeControl mode={mode} onChange={setMode} />
        </header>
        <Table
          rowKey="rowId"
          columns={columns}
          dataSource={rows}
          size="small"
          rowClassName={(row) => row === selected ? 'redis-monitor-row-selected' : ''}
          rowSelection={{
            type: 'radio',
            columnWidth: 40,
            selectedRowKeys: selected ? [selected.rowId] : [],
            onChange: ([key]) => setSelectedIndex(Number(key)),
          }}
          onRow={(row) => ({ onClick: () => setSelectedIndex(row.rowId) })}
          locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无匹配数据项" /> }}
          pagination={{
            current: currentPage,
            pageSize,
            showSizeChanger: false,
            showTotal: (total) => `共 ${total} 项 · 第 ${currentPage}/${Math.max(1, Math.ceil(total / pageSize))} 页`,
            onChange: setPage,
          }}
        />
      </section>
      {selected && <RedisValuePreview value={selected.value} mode={mode} />}
    </>
  );
}
