import { TelemetryAppProvider, TelemetryAppSelect, useTelemetryAppColumns, TelemetryIssueStatusTag, issueStatuses, clientTypes, telemetryLabel } from '@features/fa-admin-pages/components/telemetry';
import { useEffect, useRef, useState } from 'react';
import { SearchOutlined } from '@ant-design/icons';
import { Button, Form, Input, Segmented, Space, message } from 'antd';
import {
  TableActionButton,
  BaseBizTable,
  BaseDrawer,
  BaseTableUtils,
  type FaberTable,
  FaUtils,
  useTableQueryParams,
} from '@fa/ui';
import type { Admin } from '@/types';
import { telemetryIssueApi as api } from '@features/fa-admin-pages/services';
import CompactSystemList, { compactSystemColumns } from '../../base/CompactSystemList';
import IssueView from './cube/IssueView';

const serviceName = '异常 Issue';
const defaultStatus: Admin.TelemetryIssueStatus = 'OPEN';

export default function TelemetryIssueList() {
  return <TelemetryAppProvider><TelemetryIssueListContent /></TelemetryAppProvider>;
}

function TelemetryIssueListContent() {
  const [form] = Form.useForm();
  const appColumns = useTelemetryAppColumns<Admin.ClientErrorIssue>();
  const { queryParams, setFormValues, handleTableChange, fetchPageList, loading, list, paginationProps } =
    useTableQueryParams<Admin.ClientErrorIssue>(api.page, { formValues: { status: defaultStatus } }, serviceName);

  const locks = useRef(new Set<number>());
  const [pending, setPending] = useState<Record<number, Admin.TelemetryIssueStatus>>({});
  const [counts, setCounts] = useState<Partial<Record<Admin.TelemetryIssueStatus, number>>>({});
  const [countRevision, setCountRevision] = useState(0);
  const { appId, errorType, status } = queryParams.formValues;
  const { sceneId, conditionList } = queryParams;

  useEffect(() => {
    let active = true;
    setCounts({});
    Promise.allSettled(issueStatuses.map(async ({ value }) => {
      const res = await api.page({
        current: 1, pageSize: 1, sceneId, conditionList,
        query: { appId, errorType, status: value },
      });
      if (res.status === 200 && active) {
        setCounts((previous) => ({ ...previous, [value]: Number(res.data.pagination.total) }));
      }
    }));
    return () => { active = false; };
  }, [appId, errorType, sceneId, conditionList, countRevision]);

  function refreshIssues() {
    fetchPageList();
    setCountRevision((revision) => revision + 1);
  }

  async function updateStatus(records: Admin.ClientErrorIssue[], status: Admin.TelemetryIssueStatus, batch = false) {
    const targets = records.filter((record) => record.status !== status && !locks.current.has(record.id));
    if (loading || !targets.length) return;
    const ids = targets.map((record) => record.id);
    for (const id of ids) locks.current.add(id);
    setPending(previous => ({ ...previous, ...Object.fromEntries(ids.map((id) => [id, status])) }));
    let succeeded = 0;
    try {
      for (const id of ids) {
        try {
          const res = await api.updateStatus(id, status);
          if (!batch) FaUtils.showResponse(res, '更新 Issue 状态');
          if (res.status === 200) succeeded++;
        } catch {
          if (!batch) message.error('状态更新失败，请重试');
        }
      }
      if (batch) {
        const failed = ids.length - succeeded;
        if (failed) message.warning(`更新成功 ${succeeded} 条，失败 ${failed} 条`);
        else message.success(`已更新 ${succeeded} 条 Issue`);
      }
      if (succeeded) refreshIssues();
    } finally {
      for (const id of ids) locks.current.delete(id);
      setPending(previous => {
        const next = { ...previous };
        ids.forEach((id) => { delete next[id]; });
        return next;
      });
    }
  }

  function genColumns(): FaberTable.ColumnsProp<Admin.ClientErrorIssue>[] {
    const { sorter } = queryParams;
    return [
      BaseTableUtils.genIdColumn('ID', 'id', 70, sorter),
      ...appColumns,
      { ...BaseTableUtils.genSimpleSorterColumn('客户端', 'clientType', 110, sorter), render: (_, record) => telemetryLabel(clientTypes, record.clientType) },
      BaseTableUtils.genSimpleSorterColumn('异常类型', 'errorType', 140, sorter),
      BaseTableUtils.genSimpleSorterColumn('标题', 'title', 300, sorter),
      { ...BaseTableUtils.genSimpleSorterColumn('状态', 'status', 100, sorter), render: (_, record) => <TelemetryIssueStatusTag status={record.status} /> },
      BaseTableUtils.genSimpleSorterColumn('事件数', 'eventCount', 90, sorter),
      BaseTableUtils.genSimpleSorterColumn('受影响用户数', 'userCount', 132, sorter),
      BaseTableUtils.genSimpleSorterColumn('首次出现', 'firstSeenTime', 184, sorter),
      BaseTableUtils.genSimpleSorterColumn('最后出现', 'lastSeenTime', 184, sorter),
      {
        title: '操作',
        dataIndex: 'menu',
        width: 160,
        fixed: 'right',
        tcRequired: true,
        tcType: 'menu',
        render: (_, record) => <Space size={2}>
          <BaseDrawer triggerDom={<TableActionButton>详情</TableActionButton>}><IssueView record={record} /></BaseDrawer>
          {issueStatuses.map(option => <TableActionButton key={option.value}
            disabled={record.status === option.value || loading || Boolean(pending[record.id])}
            loading={pending[record.id] === option.value}
            onClick={() => updateStatus([record], option.value)}>{option.action}</TableActionButton>)}
        </Space>,
      },
    ];
  }

  return (
    <CompactSystemList
      title={serviceName}
      titleExtra={
        <Segmented
          size="small"
          aria-label="异常状态"
          value={status ?? 'ALL'}
          options={[
            ...issueStatuses.map(({ label, value }) => ({ label: `${label} ${counts[value] ?? '—'}`, value })),
            {
              label: `全部 ${issueStatuses.every(({ value }) => counts[value] !== undefined)
                ? issueStatuses.reduce((total, { value }) => total + (counts[value] ?? 0), 0)
                : '—'}`,
              value: 'ALL',
            },
          ]}
          onChange={(next) => setFormValues({ appId, errorType, status: next === 'ALL' ? undefined : next })}
        />
      }
      query={
        <Form form={form} layout="inline" colon={false} className="fa-system-list-query" onFinish={(values) => setFormValues({ ...values, status })}>
          <Form.Item name="appId" label="应用"><TelemetryAppSelect /></Form.Item>
          <Form.Item name="errorType" label="异常类型"><Input allowClear /></Form.Item>
          <Space>
            <Button type="primary" htmlType="submit" loading={loading} icon={<SearchOutlined />}>查询</Button>
            <Button onClick={() => { form.resetFields(); setFormValues({ status: defaultStatus }); }}>重置</Button>
          </Space>
        </Form>
      }
    >
      <BaseBizTable
        scrollbarPosition="bottom"
        className="fa-system-list-table"
        columnConfigInToolbar
        biz="base_client_error_issue"
        rowKey="id"
        columns={compactSystemColumns(genColumns(), ['eventCount', 'userCount', 'firstSeenTime', 'lastSeenTime'])}
        pagination={{ ...paginationProps, size: 'small' }}
        loading={loading}
        dataSource={list}
        renderCheckBtns={(keys) => {
          const selected = new Set(keys);
          const records = list.filter((record) => selected.has(record.id));
          const busy = loading || records.some((record) => Boolean(pending[record.id]));
          return issueStatuses.filter((option) => option.value !== 'OPEN').map((option) => (
            <Button
              key={option.value}
              disabled={busy || !records.some((record) => record.status !== option.value)}
              onClick={() => updateStatus(records, option.value, true)}
            >
              批量{option.action}
            </Button>
          ));
        }}
        onChange={handleTableChange}
        refreshList={refreshIssues}
      />
    </CompactSystemList>
  );
}
