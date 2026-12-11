import type { Admin } from '@/types';
import { SearchOutlined } from '@ant-design/icons';
import {
  TableActionButton,
  BaseBizTable,
  BaseBoolSelector,
  BaseTableUtils,
  clearForm,
  DictEnumApiSelector,
  type FaberTable,
  FaUtils,
  useApiLoading,
  useTableQueryParams
} from '@fa/ui';
import UserLayoutContext from '@features/fa-admin-pages/layout/user/context/UserLayoutContext';
import { msgApi } from '@features/fa-admin-pages/services';
import { Badge, Button, Form, Input, Modal, Space } from 'antd';
import { useContext, useEffect } from 'react';

import CompactSystemList, { compactSystemColumns } from '../../base/CompactSystemList';

const serviceName = '消息';
const biz = 'base_msg';

export default function MsgList() {
  const { user, refreshUnreadCount } = useContext(UserLayoutContext);
  const [form] = Form.useForm();

  const { queryParams, setFormValues, handleTableChange, setSceneId, setConditionList, setExtraParams, fetchPageList, loading, list, dicts, paginationProps } =
    useTableQueryParams<Admin.Msg>(msgApi.page, { extraParams: { toUserId: user.id }, sorter: { field: 'crtTime', order: 'descend' } }, serviceName);

  useEffect(() => {
    setExtraParams({ toUserId: user.id });
  }, [user.id]);

  function handleRefreshAll() {
    fetchPageList();
    // 全局消息数量刷新
    refreshUnreadCount();
  }

  function handleBatchRead(ids: string[]) {
    msgApi.batchRead(ids).then(() => {
      handleRefreshAll();
    });
  }

  /** 消息已读 */
  function handleReadOne(id: string) {
    msgApi.batchRead([id]).then(() => {
      handleRefreshAll();
    });
  }

  /** 全部已读 */
  function handleReadAll() {
    Modal.confirm({
      title: '全部已读',
      content: '确认标记全部消息为已读？',
      onOk: () =>
        msgApi.readAll().then((res) => {
          FaUtils.showResponse(res, '标记全部已读');
          handleRefreshAll();
        }),
    });
  }

  /** 生成表格字段List */
  function genColumns(): FaberTable.ColumnsProp<Admin.Msg>[] {
    const { sorter } = queryParams;
    return [
      // BaseTableUtils.genSimpleSorterColumn('ID', 'id', 70, sorter, false),
      BaseTableUtils.genEnumSorterColumn('消息类型', 'type', 100, sorter, dicts),
      {
        ...BaseTableUtils.genSimpleSorterColumn('消息内容', 'content', undefined, sorter),
        render: (val, record) => (
          <div>
            <Badge status={record.isRead ? 'default' : 'success'} />
            <span style={{ color: record.isRead ? 'var(--fa-text-color-light100)' : 'var(--fa-text-color)', marginLeft: 4 }}>{val}</span>
          </div>
        ),
      },
      BaseTableUtils.genSimpleSorterColumn('来源用户', 'fromUserName', 100, sorter),
      {
        ...BaseTableUtils.genBoolSorterColumn('是否已读', 'isRead', 100, sorter),
        render: (val: any) => (val ? <Badge status="default" text="是" /> : <Badge status="success" text="否" />),
      },
      ...BaseTableUtils.genCtrColumns(sorter),
      {
        title: '操作',
        dataIndex: 'opr',
        render: (_: string, record: Admin.Msg) => (
          <Space>{!record.isRead && <TableActionButton onClick={() => handleReadOne(record.id)}>已读</TableActionButton>}</Space>
        ),
        width: 70,
        fixed: 'right',
        tcRequired: true,
        tcType: 'menu',
      },
    ] as FaberTable.ColumnsProp<Admin.Msg>[];
  }

  const batchReading = useApiLoading([msgApi.getUrl('batchRead')]);
  return (
    <CompactSystemList
      title={serviceName}
      query={
        <Form form={form} layout="inline" colon={false} className="fa-system-list-query" onFinish={setFormValues}>
          <Form.Item name="type" label="消息类型">
            <DictEnumApiSelector enumName="MsgTypeEnum" placeholder="请选择消息类型" allowClear />
          </Form.Item>
          <Form.Item name="content" label="消息内容">
            <Input placeholder="请输入消息内容" allowClear />
          </Form.Item>
          <Form.Item name="isRead" label="是否已读">
            <BaseBoolSelector />
          </Form.Item>

          <Space>
            <Button type="primary" htmlType="submit" loading={loading} icon={<SearchOutlined />}>
              查询
            </Button>
            <Button onClick={() => clearForm(form)}>重置</Button>
          </Space>
        </Form>
      }
    >
      <BaseBizTable
        scrollbarPosition="bottom"
        className="fa-system-list-table"
        columnConfigInToolbar
        biz={biz}
        columns={compactSystemColumns(genColumns())}
        pagination={{ ...paginationProps, size: 'small' }}
        loading={loading}
        dataSource={list}
        rowKey={(item) => item.id}
        onChange={handleTableChange}
        refreshList={() => fetchPageList()}
        batchDelete={(ids) => msgApi.removeBatchByIds(ids)}
        onSceneChange={(v) => setSceneId(v)}
        onConditionChange={(cL) => setConditionList(cL)}
        showBatchDelBtn={false}
        showComplexQuery={false}
        renderCheckBtns={(rowKeys) => (
          <Space>
            <Button onClick={() => handleBatchRead(rowKeys)} loading={batchReading}>
              批量已读
            </Button>
          </Space>
        )}
        querySuffix={<Button onClick={handleReadAll}>全部已读</Button>}
      />
    </CompactSystemList>
  );
}
