import { type Fa, FaFullContentModal, FaUtils, useApiLoading } from '@fa/ui';
import { PermissionPanel } from '@features/fa-admin-pages/components';
import { rbacMenuApi, rbacRoleMenuApi, tenantPermissionApi } from '@features/fa-admin-pages/services';
import { type Key, type ReactElement, useState } from 'react';
import type { Rbac } from '@/types';
import './RbacRoleMenuModal.css';

interface RbacRoleMenuModalProps {
  record: Rbac.RbacRole;
  children: ReactElement;
}

function filterMenuTree(tree: Fa.TreeNode<Rbac.RbacMenu>[], allowedMenuIds: Set<string>): Fa.TreeNode<Rbac.RbacMenu>[] {
  return tree.flatMap((node) => {
    const children = node.children ? filterMenuTree(node.children, allowedMenuIds) : [];
    if (!allowedMenuIds.has(String(node.id)) && children.length === 0) return [];
    return [{ ...node, children: children.length > 0 ? children : undefined }];
  });
}

export default function RbacRoleMenuModal({ children, record }: RbacRoleMenuModalProps) {
  const [tree, setTree] = useState<Fa.TreeNode<Rbac.RbacMenu>[]>();
  const [checkedMenuIds, setCheckedMenuIds] = useState<number[]>([]); // 选中的菜单ID
  const [allowedMenuIds, setAllowedMenuIds] = useState<Set<string>>();

  const [open, setOpen] = useState(false);

  async function refreshData() {
    setTree(undefined);
    const isTenantRole = record.type === 3 || Boolean(record.tenantId);
    const [menuRes, roleMenuRes, tenantPermissionRes] = await Promise.all([
      rbacMenuApi.getTree({ query: { status: true }, sorter: 'scope ASC' }),
      rbacRoleMenuApi.getRoleMenu(record.id),
      isTenantRole && record.tenantId ? tenantPermissionApi.getMenuIds(record.tenantId) : Promise.resolve(null),
    ]);
    const allowedMenuIds = tenantPermissionRes?.data ? new Set(tenantPermissionRes.data.map(String)) : undefined;
    setAllowedMenuIds(allowedMenuIds);
    setTree(allowedMenuIds ? filterMenuTree(menuRes.data || [], allowedMenuIds) : menuRes.data || []);
    const roleMenuIds = roleMenuRes.data?.checkedMenuIds || [];
    setCheckedMenuIds(allowedMenuIds ? roleMenuIds.filter((id) => allowedMenuIds.has(String(id))) : roleMenuIds);
  }

  function handleSave() {
    rbacRoleMenuApi
      .updateRoleMenu({
        roleId: record.id,
        checkedMenuIds,
      })
      .then((res) => {
        FaUtils.showResponse(res, '更新角色权限');
        setOpen(false);
      });
  }

  const loadingKeys = [rbacRoleMenuApi.getUrl('updateRoleMenu'), rbacRoleMenuApi.getUrl(`getRoleMenu/${record.id}`)];
  loadingKeys.push(rbacMenuApi.getUrl('getTree'));
  if ((record.type === 3 || record.tenantId) && record.tenantId) {
    loadingKeys.push(tenantPermissionApi.getUrl(`getMenuIds/${record.tenantId}`));
  }
  const loading = useApiLoading(loadingKeys);
  return (
    <FaFullContentModal
      title={`角色权限设置 · ${record.name}`}
      triggerDom={children}
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (nextOpen) void refreshData();
      }}
      okText="更新"
      showOk={tree !== undefined}
      confirmLoading={loading}
      onOk={handleSave}
    >
      <div className="role-permissions">
        <PermissionPanel
          tree={tree ?? []}
          requiredMenuIds={[]}
          checkedMenuIds={checkedMenuIds}
          selectableMenuIds={allowedMenuIds ? [...allowedMenuIds] : undefined}
          loading={loading}
          onCheckedMenuIdsChange={(keys: Key[]) => setCheckedMenuIds(keys.map(Number))}
        />
      </div>
    </FaFullContentModal>
  );
}
