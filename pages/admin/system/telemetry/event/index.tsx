import { TelemetryAppProvider, TelemetryAppSelect, TelemetryAppName, clientTypes, environments, telemetryLabel } from '@features/fa-admin-pages/components/telemetry';
import { SearchOutlined } from '@ant-design/icons';
import { Button, Form, Input, Select, Space } from 'antd';
import { TableActionButton, BaseBizTable, BaseDrawer, BaseTableUtils, type FaberTable, useTableQueryParams } from '@fa/ui';
import type { Admin } from '@/types';
import { SearchGrid } from '@features/fa-admin-pages/components';
import { telemetryErrorEventApi as api } from '@features/fa-admin-pages/services';
import CompactSystemList, { compactSystemColumns } from '../../base/CompactSystemList';
import ErrorEventView from './cube/ErrorEventView';

const serviceName = '客户端异常事件';

export default function TelemetryErrorEventList() {
  return <TelemetryAppProvider><TelemetryErrorEventListContent /></TelemetryAppProvider>;
}

function TelemetryErrorEventListContent() {
  const [form] = Form.useForm();
  const { queryParams, setFormValues, handleTableChange, fetchPageList, loading, list, paginationProps } =
    useTableQueryParams<Admin.ClientErrorEvent>(api.page, {}, serviceName);
  const { sorter } = queryParams;
  const columns: FaberTable.ColumnsProp<Admin.ClientErrorEvent>[] = [
    BaseTableUtils.genIdColumn('ID', 'id', 70, sorter),
    {
      ...BaseTableUtils.genSimpleSorterColumn('应用', 'appId', 200, sorter),
      ellipsis: { showTitle: false },
      render: (_, record) => <TelemetryAppName appId={record.appId} />,
    },
    { ...BaseTableUtils.genSimpleSorterColumn('客户端', 'clientType', 110, sorter), render: (_, record) => telemetryLabel(clientTypes, record.clientType) },
    BaseTableUtils.genSimpleSorterColumn('Issue ID', 'issueId', 90, sorter),
    BaseTableUtils.genSimpleSorterColumn('异常类型', 'errorType', 140, sorter),
    BaseTableUtils.genEllipsisSorterColumn('消息', 'message', 320, sorter),
    { ...BaseTableUtils.genSimpleSorterColumn('环境', 'environment', 110, sorter), render: (_, record) => telemetryLabel(environments, record.environment) },
    BaseTableUtils.genSimpleSorterColumn('版本', 'release', 130, sorter),
    BaseTableUtils.genSimpleSorterColumn('用户', 'userId', 120, sorter),
    BaseTableUtils.genEllipsisSorterColumn('会话', 'sessionId', 260, sorter),
    BaseTableUtils.genSimpleSorterColumn('发生时间', 'occurTime', 184, sorter),
    {
      title: '操作',
      dataIndex: 'menu',
      width: 40,
      fixed: 'right',
      tcRequired: true,
      tcType: 'menu',
      render: (_, record) => (
        <Space>
          <BaseDrawer triggerDom={<TableActionButton>详情</TableActionButton>}>
            <ErrorEventView record={record} />
          </BaseDrawer>
        </Space>
      )
    },
  ];
  return (
    <CompactSystemList
      title={serviceName}
      query={
        <SearchGrid
          form={form}
          layout="inline"
          colon={false}
          labelCol={{}}
          className="fa-system-list-query"
          style={{ display: 'flex', flex: '1 1 0', flexWrap: 'nowrap', justifyContent: 'safe flex-end', minHeight: 0, overflowX: 'auto' }}
          onFinish={() => setFormValues(form.getFieldsValue(true))}
          btns={
            <>
              <Button type="primary" htmlType="submit" loading={loading} icon={<SearchOutlined />}>查询</Button>
              <Button onClick={() => { form.resetFields(); setFormValues({}); }}>重置</Button>
            </>
          }
        >
          <Form.Item name="appId" label="应用"><TelemetryAppSelect style={{ width: 200 }} /></Form.Item>
          <Form.Item name="errorType" label="异常类型"><Input allowClear placeholder="如 TypeError" /></Form.Item>
          <Form.Item name="clientType" label="客户端"><Select allowClear placeholder="全部客户端" options={clientTypes} /></Form.Item>
          <Form.Item name="environment" label="环境"><Select allowClear placeholder="全部环境" options={environments} /></Form.Item>
          <Form.Item name="release" label="版本"><Input allowClear placeholder="如 1.0.0" /></Form.Item>
        </SearchGrid>
      }
    >
      <BaseBizTable
        scrollbarPosition="bottom"
        className="fa-system-list-table"
        columnConfigInToolbar
        biz="base_client_error_event"
        rowKey="id"
        columns={compactSystemColumns(columns, ['issueId', 'release', 'occurTime'])}
        pagination={{ ...paginationProps, size: 'small' }}
        loading={loading}
        dataSource={list}
        onChange={handleTableChange}
        refreshList={fetchPageList}
      />
    </CompactSystemList>
  );
}
