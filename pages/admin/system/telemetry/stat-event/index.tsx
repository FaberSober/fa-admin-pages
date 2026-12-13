import { TelemetryAppProvider, TelemetryAppSelect, useTelemetryAppColumns, TelemetryAppName, clientTypes, environments, eventTypes, telemetryLabel } from '@features/fa-admin-pages/components/telemetry';
import { SearchOutlined } from '@ant-design/icons';
import { Button, Descriptions, Form, Input, Select } from 'antd';
import { TableActionButton, BaseBizTable, BaseDrawer, BaseTableUtils, type FaberTable, useTableQueryParams } from '@fa/ui';
import type { Admin } from '@/types';
import { SearchGrid } from '@features/fa-admin-pages/components';
import { telemetryStatEventApi as api } from '@features/fa-admin-pages/services';
import CompactSystemList, { compactSystemColumns } from '../../base/CompactSystemList';

const serviceName = 'Telemetry 业务事件';

export default function TelemetryStatEventList() {
  return <TelemetryAppProvider><TelemetryStatEventListContent /></TelemetryAppProvider>;
}

function TelemetryStatEventListContent() {
  const [form] = Form.useForm();
  const appColumns = useTelemetryAppColumns<Admin.StatEvent>();
  const { queryParams, setFormValues, handleTableChange, fetchPageList, loading, list, paginationProps } =
    useTableQueryParams<Admin.StatEvent>(api.page, {}, serviceName);
  const { sorter } = queryParams;
  const columns: FaberTable.ColumnsProp<Admin.StatEvent>[] = [
    BaseTableUtils.genIdColumn('ID', 'id', 70, sorter),
    ...appColumns,
    { ...BaseTableUtils.genSimpleSorterColumn('客户端', 'clientType', 110, sorter), render: (_, record) => telemetryLabel(clientTypes, record.clientType) },
    { ...BaseTableUtils.genSimpleSorterColumn('事件类型', 'eventType', 110, sorter), render: (_, record) => telemetryLabel(eventTypes, record.eventType) },
    BaseTableUtils.genEllipsisSorterColumn('事件编码', 'eventCode', 220, sorter),
    BaseTableUtils.genSimpleSorterColumn('模块', 'module', 120, sorter),
    BaseTableUtils.genSimpleSorterColumn('用户', 'userId', 110, sorter),
    BaseTableUtils.genSimpleSorterColumn('结果', 'result', 90, sorter),
    { ...BaseTableUtils.genSimpleSorterColumn('环境', 'environment', 110, sorter), render: (_, record) => telemetryLabel(environments, record.environment) },
    BaseTableUtils.genSimpleSorterColumn('版本', 'release', 120, sorter),
    BaseTableUtils.genEllipsisSorterColumn('会话', 'sessionId', 260, sorter),
    BaseTableUtils.genSimpleSorterColumn('发生时间', 'occurTime', 184, sorter),
    {
      title: '操作', dataIndex: 'menu', width: 40, fixed: 'right',
      tcRequired: true,
      tcType: 'menu',
      render: (_, record) => <BaseDrawer triggerDom={<TableActionButton>详情</TableActionButton>}><EventDetail record={record} /></BaseDrawer>,
    },
  ];

  return (
    <CompactSystemList
      title={serviceName}
      query={
        <SearchGrid
          form={form}
          layout="inline"
          labelCol={{}}
          colon={false}
          className="fa-system-list-query"
          style={{ flex: '1 1 640px', minHeight: 0 }}
          onFinish={() => setFormValues(form.getFieldsValue(true))}
          btns={
            <>
              <Button type="primary" htmlType="submit" loading={loading} icon={<SearchOutlined />}>查询</Button>
              <Button onClick={() => { form.resetFields(); setFormValues({}); }}>重置</Button>
            </>
          }
        >
          <Form.Item name="appId" label="应用"><TelemetryAppSelect style={{ width: 200 }} /></Form.Item>
          <Form.Item name="clientType" label="客户端"><Select allowClear placeholder="全部客户端" options={clientTypes} /></Form.Item>
          <Form.Item name="eventType" label="事件类型"><Select allowClear placeholder="全部事件类型" options={eventTypes} /></Form.Item>
          <Form.Item name="environment" label="环境"><Select allowClear placeholder="全部环境" options={environments} /></Form.Item>
          <Form.Item name="release" label="版本"><Input allowClear /></Form.Item>
          <Form.Item name="eventCode" label="事件编码"><Input allowClear /></Form.Item>
          <Form.Item name="userId" label="用户"><Input allowClear /></Form.Item>
          <Form.Item name="sessionId" label="会话"><Input allowClear /></Form.Item>
        </SearchGrid>
      }
    >
      <BaseBizTable
        scrollbarPosition="bottom"
        className="fa-system-list-table"
        columnConfigInToolbar
        biz="base_stat_event"
        rowKey="id"
        columns={compactSystemColumns(columns, ['release', 'occurTime'])}
        pagination={{ ...paginationProps, size: 'small' }}
        loading={loading}
        dataSource={list}
        onChange={handleTableChange}
        refreshList={fetchPageList}
      />
    </CompactSystemList>
  );
}

function EventDetail({ record }: { record: Admin.StatEvent }) {
  return <Descriptions column={1} size="small" bordered>
    <Descriptions.Item label="事件">{record.eventCode}</Descriptions.Item>
    <Descriptions.Item label="应用"><TelemetryAppName appId={record.appId} /></Descriptions.Item>
    <Descriptions.Item label="客户端 / 环境">{telemetryLabel(clientTypes, record.clientType)} / {telemetryLabel(environments, record.environment)}</Descriptions.Item>
    <Descriptions.Item label="类型">{telemetryLabel(eventTypes, record.eventType)}</Descriptions.Item>
    <Descriptions.Item label="模块">{record.module || '--'}</Descriptions.Item>
    <Descriptions.Item label="用户 / 租户">{record.userId || '--'} / {record.tenantId || '--'}</Descriptions.Item>
    <Descriptions.Item label="结果 / 耗时">{record.result || '--'} / {record.duration ?? '--'} ms</Descriptions.Item>
    <Descriptions.Item label="属性"><pre>{JSON.stringify(record.properties, null, 2)}</pre></Descriptions.Item>
    <Descriptions.Item label="上下文"><pre>{JSON.stringify(record.context, null, 2)}</pre></Descriptions.Item>
  </Descriptions>;
}
