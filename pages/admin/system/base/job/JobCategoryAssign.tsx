import { TableActionButton, DragModal } from '@fa/ui';
import { jobApi } from '@features/fa-admin-pages/services';
import { TreeSelect } from 'antd';
import { useState } from 'react';
import type { Admin } from '@/types';
import { categoryOptions, type CategoryNode } from '@features/fa-admin-pages/components';
export default function JobCategoryAssign({ record, nodes, onFinish }: { record: Admin.Job; nodes: CategoryNode[]; onFinish: () => void }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState<number | undefined>();
  const [saving, setSaving] = useState(false);
  return (
    <>
      <TableActionButton
        onClick={() => {
          setValue(record.categoryId ?? undefined);
          setOpen(true);
        }}
      >分类</TableActionButton>
      <DragModal
        title="设置任务分类"
        open={open}
        confirmLoading={saving}
        onCancel={() => setOpen(false)}
        onOk={async () => {
          setSaving(true);
          try {
            await jobApi.changeCategory(record.id, value ?? null);
            setOpen(false);
            onFinish();
          } finally {
            setSaving(false);
          }
        }}
      >
        <TreeSelect
          style={{ width: '100%' }}
          allowClear
          placeholder="未分类"
          value={value}
          treeData={categoryOptions(nodes)}
          treeDefaultExpandAll
          onChange={setValue}
        />
      </DragModal>
    </>
  );
}
