import { AppstoreOutlined, PlusOutlined, TeamOutlined } from '@ant-design/icons';
import { FolderTree, useTreeData } from '@features/fa-admin-pages/components';
import { departmentApi } from '@features/fa-admin-pages/services';
import { Fa } from '@fa/ui';
import { Button, Space, Splitter, Tooltip } from 'antd';
import { useState } from 'react';
import useBus, { dispatch } from 'use-bus';
import type { Admin } from '@/types';
import DepartmentModal from '../department/modal/DepartmentModal';
import UserList from './cube/UserList';
import './index.scss';

export default function UserDepartmentManage() {
  const departmentTree = useTreeData(departmentApi);
  const [departmentId, setDepartmentId] = useState<string>();
  const [editor, setEditor] = useState<{ parentId: string | 0 } | { record: Admin.Department }>();
  const department = departmentTree.list.find((item) => item.id === departmentId);
  const editingDepartment = editor && 'record' in editor ? editor.record : undefined;

  useBus([Fa.Constant.TREE_REFRESH_BUS_KEY], departmentTree.reload, [departmentTree.reload]);

  function onDepartmentSaved() {
    setEditor(undefined);
    void departmentTree.reload();
  }

  return (
    <div className="fa-user-department-page">
      <Splitter className="fa-user-department-layout">
        <Splitter.Panel defaultSize={268} min={240} max="50%" collapsible style={{ overflow: 'hidden' }}>
          <aside className="fa-user-department-sider" aria-label="部门导航">
            <FolderTree
              title={
                <Space size={6}>
                  <TeamOutlined style={{ color: 'var(--primary-color, #1677ff)' }} />
                  部门目录
                </Space>
              }
              tree={departmentTree}
              value={department?.id}
              onChange={setDepartmentId}
              pinned={[{ value: undefined, label: '全部部门', icon: <AppstoreOutlined /> }]}
              itemLabel="部门"
              showTreeControls
              onCreate={(parentId) => setEditor({ parentId })}
              onEdit={(record) => setEditor({ record })}
              onRemoved={() => setDepartmentId(undefined)}
              renderNodeActions={(record) => (
                <Tooltip title="新增用户">
                  <Button
                    type="text"
                    size="small"
                    aria-label="新增用户"
                    icon={<PlusOutlined />}
                    onClick={() => dispatch({ type: '@@UserModal/SHOW_ADD', payload: { departmentId: record.id } })}
                  />
                </Tooltip>
              )}
            />
          </aside>
        </Splitter.Panel>

        <Splitter.Panel style={{ overflow: 'hidden' }}>
          <main className="fa-user-department-main">
            <UserList departmentId={department?.id} departmentName={department?.name} />
          </main>
        </Splitter.Panel>
      </Splitter>

      <DepartmentModal
        title={editingDepartment ? '编辑部门' : '新增部门'}
        open={Boolean(editor)}
        parentId={editor && 'parentId' in editor ? editor.parentId : undefined}
        record={editingDepartment}
        onCancel={() => setEditor(undefined)}
        fetchFinish={onDepartmentSaved}
        destroyOnHidden
      />
    </div>
  );
}
