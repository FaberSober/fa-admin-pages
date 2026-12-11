import { ReloadOutlined } from '@ant-design/icons';
import { TableActionButton, BaseBizTable, BaseTableUtils, type Fa, type FaberTable, useTableQueryParams } from '@fa/ui';
import useAutoRefresh from '@features/fa-admin-pages/hooks/useAutoRefresh';
import { remoteClientApi } from '@features/fa-admin-pages/services';
import type { RemoteClient } from '@features/fa-admin-pages/types';
import { Button, Tag } from 'antd';
import dayjs from 'dayjs';
import { useCallback, useState } from 'react';
import RemoteLogViewer from './components/RemoteLogViewer';
import CompactSystemList, { compactSystemColumns } from '../../base/CompactSystemList';
import CompactSystemListHelp from '../../base/CompactSystemListHelp';

const formatTime = (value: number | string | null | undefined) => {
  if (value == null || value === '') return '-';
  const timestamp = Number(value);
  return Number.isFinite(timestamp) ? dayjs(timestamp).format('YYYY-MM-DD HH:mm:ss') : '-';
};

export default function RemoteClientList() {
  const [selectedClient, setSelectedClient] = useState<RemoteClient.Client>();
  const loadPage = useCallback((params: Fa.BasePageProps) => remoteClientApi.page(params), []);
  const { queryParams, handleTableChange, fetchPageList, fetchPageListSilently, loading, list, paginationProps } = useTableQueryParams<RemoteClient.Client>(
    loadPage,
    { sorter: { field: 'connectedAt', order: 'descend' } },
    '在线调试',
  );
  useAutoRefresh(5, () => {
    if (!loading) fetchPageListSilently();
  });

  const columns: FaberTable.ColumnsProp<RemoteClient.Client>[] = [
    { ...BaseTableUtils.genSimpleSorterColumn('账号', 'username', 140, queryParams.sorter), render: (_, record) => record.username || '-' },
    { ...BaseTableUtils.genSimpleSorterColumn('姓名', 'name', 120, queryParams.sorter), render: (_, record) => record.name || '-' },
    { ...BaseTableUtils.genSimpleSorterColumn('类别', 'clientType', 100, queryParams.sorter), render: (value: string) => <Tag>{value}</Tag> },
    { ...BaseTableUtils.genSimpleSorterColumn('应用', 'appName', 150, queryParams.sorter), render: (value: string | null) => value || '-' },
    { ...BaseTableUtils.genSimpleSorterColumn('版本', 'release', 100, false), render: (value: string | null) => value || '-' },
    { ...BaseTableUtils.genSimpleSorterColumn('运行时', 'runtime', 110, false), render: (value: string | null) => value || '-' },
    { ...BaseTableUtils.genSimpleSorterColumn('平台', 'platform', 100, false), render: (value: string | null) => value || '-' },
    { ...BaseTableUtils.genSimpleSorterColumn('设备', 'deviceModel', 150, false), ellipsis: true, render: (value: string | null) => value || '-' },
    { ...BaseTableUtils.genTimeSorterColumn('连接时间', 'connectedAt', 180, queryParams.sorter), render: formatTime },
    { ...BaseTableUtils.genTimeSorterColumn('最近心跳', 'lastSeenAt', 180, queryParams.sorter), render: formatTime },
    {
      title: '操作',
      dataIndex: 'opr',
      width: 40,
      fixed: 'right',
      tcRequired: true,
      tcType: 'menu',
      render: (_, record) => (
        <TableActionButton title="实时日志" onClick={() => setSelectedClient(record)}>
          日志
        </TableActionButton>
      ),
    },
  ];

  return (
    <CompactSystemList
      title="在线调试"
      query={null}
      titleExtra={
        <CompactSystemListHelp title="在线调试说明">
          <div>仅显示已登录且仍有 WebSocket 心跳的客户端；App 进入后台或断开连接后会离线。页面每 5 秒自动刷新一次。</div>
        </CompactSystemListHelp>
      }
    >
      <BaseBizTable<RemoteClient.Client>
        scrollbarPosition="bottom"
        className="fa-system-list-table"
        columnConfigInToolbar
        topBtns={
          <Button size="small" icon={<ReloadOutlined />} loading={loading} onClick={fetchPageList}>
            刷新
          </Button>
        }
        biz="base_remote_client_v1"
        rowKey="id"
        columns={compactSystemColumns(columns, ['release', 'runtime', 'connectedAt', 'lastSeenAt'])}
        loading={loading}
        dataSource={list}
        pagination={{ ...paginationProps, size: 'small', pageSizeOptions: ['10', '20', '50', '100'] }}
        onChange={handleTableChange}
        refreshList={fetchPageList}
        showCheckbox={false}
        showComplexQuery={false}
        showBatchDelBtn={false}
      />
      {selectedClient && <RemoteLogViewer client={selectedClient} onClose={() => setSelectedClient(undefined)} />}
    </CompactSystemList>
  );
}
