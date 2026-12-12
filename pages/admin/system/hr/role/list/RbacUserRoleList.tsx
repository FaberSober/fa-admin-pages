import { useEffect } from 'react';
import { PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { Button, Form, Input, Space } from 'antd';
import {
  AuthDelBtn,
  BaseBizTable,
  BaseTableUtils,
  BizUserSelect,
  clearForm,
  CompactSystemList,
  type FaberTable,
  FaUtils,
  type SelectedUser,
  useDelete,
  useTableQueryParams,
} from '@fa/ui';
import type { Rbac } from '@/types';
import { rbacUserRoleApi as api } from '@features/fa-admin-pages/services';

const serviceName = '';
const biz = 'RbacUserRoleList';

export interface RbacUserRoleListProps {
  rbacRole: Rbac.RbacRole;
}

export default function RbacUserRoleList({ rbacRole }: RbacUserRoleListProps) {
  const [form] = Form.useForm();

  const { queryParams, setFormValues, setExtraParams, handleTableChange, fetchPageList, loading, list, paginationProps } =
    useTableQueryParams<Rbac.RbacUserRoleRetVo>(
      api.pageVo,
      { extraParams: { roleId: rbacRole.id }, sorter: { field: 'crtTime', order: 'descend' } },
      serviceName,
    );

  useEffect(() => {
    setExtraParams({ roleId: rbacRole.id });
  }, [rbacRole]);

  const [handleDelete] = useDelete<string>(api.remove, fetchPageList, serviceName);

  function handleAddUsers(users: SelectedUser[], callback: any, error: any) {
    api
      .addUsers(
        users.map((i) => i.id),
        rbacRole.id,
      )
      .then((res) => {
        FaUtils.showResponse(res, '添加用户角色');
        callback();
        fetchPageList();
      })
      .catch(() => error());
  }

  /** 生成表格字段List */
  function genColumns() {
    const { sorter } = queryParams;
    return [
      BaseTableUtils.genEllipsisSorterColumn('用户名称', 'name', 150, sorter),
      BaseTableUtils.genEllipsisSorterColumn('用户账户', 'username', undefined, sorter),
      ...BaseTableUtils.genCtrColumns(sorter).map((column) =>
        column.dataIndex === 'crtTime' ? { ...column, width: 184, className: 'fa-system-list-number' } : column,
      ),
      ...BaseTableUtils.genUpdateColumns(sorter),
      {
        title: '操作',
        dataIndex: 'opr',
        render: (_, record) => <AuthDelBtn showIcon={false} handleDelete={() => handleDelete(record.id)} />,
        width: 40,
        minWidth: 40,
        fixed: 'right',
        tcRequired: true,
        tcType: 'menu',
      },
    ] as FaberTable.ColumnsProp<Rbac.RbacUserRoleRetVo>[];
  }

  return (
    <CompactSystemList
      aria-label="角色用户列表"
      query={
        <Form form={form} layout="inline" onFinish={setFormValues} colon={false} className="fa-system-list-query">
          <Form.Item name="name" label="用户名称">
            <Input placeholder="请输入用户名称" allowClear />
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
        biz={biz}
        className="fa-system-list-table"
        scrollbarPosition="bottom"
        columnConfigInToolbar
        topBtns={
          <BizUserSelect onChange={handleAddUsers}>
            <Button icon={<PlusOutlined />} type="primary">
              新增用户
            </Button>
          </BizUserSelect>
        }
        columns={genColumns()}
        pagination={paginationProps}
        loading={loading}
        dataSource={list}
        rowKey={(item) => item.id}
        onChange={handleTableChange}
        refreshList={() => fetchPageList()}
        batchDelete={(ids) => api.removeBatchByIds(ids)}
        showComplexQuery={false}
      />
    </CompactSystemList>
  );
}
