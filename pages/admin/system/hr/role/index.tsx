import { DownloadOutlined, SearchOutlined } from '@ant-design/icons';
import { TableActionButton, AuthDelBtn, BaseBizTable, BaseDrawer, BaseTableUtils, clearForm, type FaberTable, useDelete, useExport, useTableQueryParams } from '@fa/ui';
import UserLayoutContext from '@features/fa-admin-pages/layout/user/context/UserLayoutContext';
import { rbacRoleApi } from '@features/fa-admin-pages/services';
import { Button, Form, Input, Space, Tag } from 'antd';
import { useContext } from 'react';
import type { Rbac } from '@/types';
import CompactSystemList, { compactSystemColumns } from '../../base/CompactSystemList';
import RbacUserRoleList from './list/RbacUserRoleList';
import RbacRoleMenuDrawer from './modal/RbacRoleMenuDrawer';
import RbacRoleModal from './modal/RbacRoleModal';

const serviceName = '角色';
const biz = 'base_rbac_role';

const ROLE_TYPE_OPTIONS = [
  { value: 1, label: '全局超管', color: 'red' },
  { value: 2, label: '全局', color: 'blue' },
  { value: 3, label: '租户', color: 'green' },
] as const;

export default function RbacRoleList() {
  const [form] = Form.useForm();
  const { user, selectedTenant } = useContext(UserLayoutContext);

  const { queryParams, setFormValues, handleTableChange, setSceneId, setConditionList, fetchPageList, loading, list, paginationProps } =
    useTableQueryParams<Rbac.RbacRole>(rbacRoleApi.page, { sorter: { field: 'crtTime', order: 'descend' } }, serviceName);

  const [handleDelete] = useDelete<string>(rbacRoleApi.remove, fetchPageList, serviceName);
  const [exporting, fetchExportExcel] = useExport(rbacRoleApi.exportExcel, queryParams);

  function getRoleType(record: Rbac.RbacRole): 1 | 2 | 3 {
    if (record.type) return record.type;
    if (String(record.id) === '1') return 1;
    return record.tenantId ? 3 : 2;
  }

  function canManageRole(record: Rbac.RbacRole) {
    const type = getRoleType(record);
    if (user.superAdmin) return true;
    if (type === 1 || !selectedTenant?.isAdmin) return false;
    return type === 3 && record.tenantId === selectedTenant.tenantId;
  }

  function canCreateRole() {
    return user.superAdmin || selectedTenant?.isAdmin;
  }

  /** 生成表格字段List */
  function genColumns() {
    const { sorter } = queryParams;
    const columns: FaberTable.ColumnsProp<Rbac.RbacRole>[] = [
      BaseTableUtils.genSimpleSorterColumn('角色名称', 'name', 200, sorter),
      BaseTableUtils.genEllipsisSorterColumn('角色描述', 'remarks', undefined, sorter),
      {
        ...BaseTableUtils.genSimpleSorterColumn('类型', 'type', 110, sorter),
        render: (_, record) => {
          const option = ROLE_TYPE_OPTIONS.find((item) => item.value === getRoleType(record));
          return <Tag color={option?.color}>{option?.label}</Tag>;
        },
      },
      {
        ...BaseTableUtils.genSimpleSorterColumn('租户名称', 'tenantId', 180, sorter),
        render: (_, record) => record.tenantName || record.tenantId || '-',
      },
      BaseTableUtils.genBoolSorterColumn('是否启用', 'status', 100, sorter),
      ...BaseTableUtils.genCtrColumns(sorter),
      ...BaseTableUtils.genUpdateColumns(sorter),
      {
        title: '操作',
        dataIndex: 'opr',
        render: (_, record) => (
          <Space size={4}>
            {canManageRole(record) && (
              <>
                <RbacRoleModal editBtn title={`编辑${serviceName}信息`} record={record} fetchFinish={fetchPageList} />
                <RbacRoleMenuDrawer record={record}>
                  <TableActionButton>权限</TableActionButton>
                </RbacRoleMenuDrawer>
                <BaseDrawer title="角色用户列表" triggerDom={<TableActionButton>用户</TableActionButton>}>
                  <RbacUserRoleList rbacRole={record} />
                </BaseDrawer>
                <AuthDelBtn showIcon={false} handleDelete={() => handleDelete(record.id)} />
              </>
            )}
          </Space>
        ),
        width: 200,
        fixed: 'right',
        tcRequired: true,
        tcType: 'menu',
      },
    ];
    return compactSystemColumns(columns);
  }

  return (
    <CompactSystemList
      title="角色权限管理"
      query={
        <Form form={form} layout="inline" colon={false} onFinish={setFormValues} className="fa-system-list-query">
          <Form.Item name="name" label="角色名称">
            <Input placeholder="请输入角色名称" allowClear />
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
        columnConfigInToolbar
        topBtns={
          <Space className="fa-system-list-top-actions" wrap>
            {canCreateRole() && <RbacRoleModal addBtn title={`新增${serviceName}信息`} fetchFinish={fetchPageList} />}
            <Button loading={exporting} icon={<DownloadOutlined />} onClick={fetchExportExcel}>
              导出
            </Button>
          </Space>
        }
        columns={genColumns()}
        pagination={paginationProps}
        loading={loading}
        dataSource={user.superAdmin ? list : list.filter((item) => getRoleType(item) !== 1)}
        rowSelection={
          user.superAdmin
            ? undefined
            : {
                getCheckboxProps: (record) => ({ disabled: !canManageRole(record) }),
              }
        }
        rowKey={(item) => item.id}
        onChange={handleTableChange}
        refreshList={() => fetchPageList()}
        batchDelete={(ids) => rbacRoleApi.removeBatchByIds(ids)}
        onSceneChange={(v) => setSceneId(v)}
        onConditionChange={(cL) => setConditionList(cL)}
      />
    </CompactSystemList>
  );
}
