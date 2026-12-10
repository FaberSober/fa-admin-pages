import { DownloadOutlined, SearchOutlined } from '@ant-design/icons';
import { Button, Form, Input, Space } from 'antd';
import { AuthDelBtn, BaseBizTable, BaseTableUtils, clearForm, type FaberTable, useDelete, useExport, useTableQueryParams } from '@fa/ui';
import { userTokenApi as api } from '@features/fa-admin-pages/services';
import type { Admin } from '@/types';
import UserTokenModal from './modal/UserTokenModal';

import CompactSystemList, { compactSystemColumns } from '../../base/CompactSystemList';

const serviceName = '用户token';
const biz = 'base_user_token';

/**
 * BASE-用户token表格查询
 */
export default function UserTokenList() {
  const [form] = Form.useForm();

  const { queryParams, setFormValues, handleTableChange, setSceneId, setConditionList, fetchPageList, loading, list, paginationProps } =
    useTableQueryParams<Admin.UserToken>(api.minePage, {}, serviceName);

  const [handleDelete] = useDelete<number>(api.remove, fetchPageList, serviceName);
  const [exporting, fetchExportExcel] = useExport(api.exportExcel, queryParams);

  /** 生成表格字段List */
  function genColumns() {
    const { sorter } = queryParams;
    return [
      BaseTableUtils.genIdColumn('Token', 'id', 300, sorter),
      // BaseTableUtils.genSimpleSorterColumn('用户ID', 'userId', 100, sorter),
      BaseTableUtils.genBoolSorterColumn('是否有效', 'valid', 100, sorter),
      BaseTableUtils.genSimpleSorterColumn('备注', 'remark', undefined, sorter),
      ...BaseTableUtils.genCtrColumns(sorter),
      ...BaseTableUtils.genUpdateColumns(sorter),
      {
        title: '操作',
        dataIndex: 'menu',
        render: (_, r) => (
          <Space>
            <UserTokenModal editBtn title={`编辑${serviceName}信息`} record={r} fetchFinish={fetchPageList} />
            <AuthDelBtn showIcon={false} handleDelete={() => handleDelete(r.id)} />
          </Space>
        ),
        width: 120,
        fixed: 'right',
        tcRequired: true,
        tcType: 'menu',
      },
    ] as FaberTable.ColumnsProp<Admin.UserToken>[];
  }

  return (
    <CompactSystemList
      title={serviceName}
      query={
        <Form form={form} layout="inline" colon={false} className="fa-system-list-query" onFinish={setFormValues}>
          <Form.Item name="search" label="搜索">
            <Input placeholder="请输入搜索内容" />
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
        className="fa-system-list-table"
        columnConfigInToolbar
        topBtns={
          <Space className="fa-system-list-top-actions" wrap>
            <UserTokenModal addBtn title={`新增${serviceName}信息`} fetchFinish={fetchPageList} />
            <Button loading={exporting} icon={<DownloadOutlined />} onClick={fetchExportExcel}>
              导出
            </Button>
          </Space>
        }
        rowKey="id"
        biz={biz}
        columns={compactSystemColumns(genColumns())}
        pagination={{ ...paginationProps, size: 'small' }}
        loading={loading}
        dataSource={list}
        onChange={handleTableChange}
        refreshList={() => fetchPageList()}
        batchDelete={(ids) => api.removeBatchByIds(ids)}
        onSceneChange={(v) => setSceneId(v)}
        onConditionChange={(cL) => setConditionList(cL)}
      />
    </CompactSystemList>
  );
}
